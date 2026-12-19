import { Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { ngpDatePicker, provideDatePickerState } from 'ng-primitives/date-picker';
import { page } from 'vitest/browser';

import { provideDragoneDatePickerConfig } from '../../providers/date-picker-config';
import {
  datePickerDragoneStateFactory,
  provideDatePickerDragoneState
} from '../../state/date-picker-state';
import type { IETFLanguageTag } from '../../utils/guards';
import { CalendarPeriodSelect, DEFAULT_YEAR_RANGE, type CalendarPeriodUnit } from './period-select';

@Component({
  imports: [CalendarPeriodSelect],
  template: `
    <drgn-calendar-period-select
      [unit]="unit()"
      [value]="value()"
      (periodSelected)="periodSelected.emit($event)"
    />
    <span data-testid="focused-date" [attr.data-focused]="focusedDateKey()"></span>
  `,
  providers: [
    provideDatePickerState(),
    provideDragoneDatePickerConfig(),
    provideDatePickerDragoneState({ inherit: false })
  ]
})
class PeriodSelectTestHost {
  readonly min = input<Date | undefined>(undefined);
  readonly max = input<Date | undefined>(undefined);
  readonly unit = input<CalendarPeriodUnit>('year');
  readonly value = input<number | null>(null);
  readonly focusDate = input(new Date(2026, 7, 25));
  readonly periodSelected = output<number>();
  // `min`/`max` must be initialized first: the factory captures these signals by reference.
  readonly state = ngpDatePicker<Date>({ min: this.min, max: this.max });

  protected readonly focusedDateKey = computed(() => {
    const date = this.state.focusedDate();
    if (!date) {
      return 'none';
    }
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  });

  constructor() {
    datePickerDragoneStateFactory<Date>({
      locale: signal<IETFLanguageTag | undefined>(undefined),
      options: signal<Intl.DateTimeFormatOptions | undefined>(undefined),
      keepInvalid: signal(true),
      showToday: signal(true)
    });
    // Mirrors how the calendar resolves the focused date when it opens. The state write is
    // untracked so a later selection is not overwritten when the state signals change.
    effect(() => {
      const date = this.focusDate();
      untracked(() => this.state.setFocusedDate(date, 'program', 'forward'));
    });
  }
}

function renderedOptionLabels(): string[] {
  return page
    .getByRole('option')
    .elements()
    .map(element => element.textContent?.trim() ?? '');
}

function renderedOptionYears(): number[] {
  return renderedOptionLabels().map(Number);
}

async function mountPeriodSelect(focusDate = new Date(2026, 7, 25)) {
  const unit = signal<CalendarPeriodUnit>('year');
  const min = signal<Date | undefined>(undefined);
  const max = signal<Date | undefined>(undefined);
  const periodSelected = vi.fn<(value: number) => void>();

  const rendered = await render(PeriodSelectTestHost, {
    inputs: { unit, min, max, focusDate },
    outputs: { periodSelected }
  });
  const combobox = rendered.locator.getByRole('combobox');

  return {
    unit,
    min,
    max,
    periodSelected,
    openSelect: async () => {
      await combobox.click();
    },
    selectOption: async (name: string | RegExp) => {
      const option = page.getByRole('option', { name });
      await option.click();
      // The options only exist while the panel is open, so their removal proves it closed.
      await expect.element(option).not.toBeInTheDocument();
    }
  };
}

describe(CalendarPeriodSelect, () => {
  describe('year unit', () => {
    it('renders the bounded year range around the current year', async () => {
      const { openSelect } = await mountPeriodSelect();

      await openSelect();

      const currentYear = new Date().getFullYear();
      await expect.element(page.getByRole('option', { name: String(currentYear) })).toBeVisible();

      const years = renderedOptionYears();
      expect(years).toContain(currentYear);
      expect(years[0]).toBe(currentYear);
      expect(years.at(-1)).toBe(currentYear - DEFAULT_YEAR_RANGE);
    });

    it('keeps the default range anchored to the current year after selecting a year', async () => {
      const { openSelect, selectOption } = await mountPeriodSelect();

      // Select a year far from the current one.
      await openSelect();
      await selectOption('2020');

      // Reopen the select: the range must NOT follow the selected year.
      await openSelect();

      const currentYear = new Date().getFullYear();
      await expect.element(page.getByRole('option', { name: String(currentYear) })).toBeVisible();

      const years = renderedOptionYears();
      expect(years[0]).toBe(currentYear);
      expect(years.at(-1)).toBe(currentYear - DEFAULT_YEAR_RANGE);
    });

    it('moves the focused date to the selected year and emits periodSelected', async () => {
      const { openSelect, selectOption, periodSelected } = await mountPeriodSelect();

      await openSelect();
      await selectOption('2020');

      await expect
        .element(page.getByTestId('focused-date'))
        .toHaveAttribute('data-focused', '2020-8-25');
      expect(periodSelected).toHaveBeenCalledWith(2020);
    });

    it('clamps February 29 to February 28 when selecting a non-leap year', async () => {
      const { openSelect, selectOption } = await mountPeriodSelect(new Date(2024, 1, 29));

      await openSelect();
      await selectOption('2025');

      await expect
        .element(page.getByTestId('focused-date'))
        .toHaveAttribute('data-focused', '2025-2-28');
    });

    it('bounds the list with min and max', async () => {
      const { min, max, openSelect } = await mountPeriodSelect();

      min.set(new Date(2020, 0, 1));
      max.set(new Date(2030, 11, 31));

      await openSelect();
      await expect.element(page.getByRole('option', { name: '2030' })).toBeVisible();

      const years = renderedOptionYears();
      expect(Math.min(...years)).toBeGreaterThanOrEqual(2020);
      expect(Math.max(...years)).toBeLessThanOrEqual(2030);
    });
  });

  describe('month unit', () => {
    it('renders 12 localized month options', async () => {
      const { unit, openSelect } = await mountPeriodSelect();
      unit.set('month');

      await openSelect();
      await expect.element(page.getByRole('option', { name: /agosto/i })).toBeVisible();

      const months = renderedOptionLabels();
      expect(months).toHaveLength(12);
      expect(months[7].toLowerCase()).toContain('agosto');
    });

    it('moves the focused date to the selected month and emits periodSelected', async () => {
      const { unit, openSelect, selectOption, periodSelected } = await mountPeriodSelect();
      unit.set('month');

      await openSelect();
      await selectOption(/gennaio/i);

      await expect
        .element(page.getByTestId('focused-date'))
        .toHaveAttribute('data-focused', '2026-1-25');
      expect(periodSelected).toHaveBeenCalledWith(0);
    });

    it('clamps January 31 to February 28 when selecting February in a non-leap year', async () => {
      const { unit, openSelect, selectOption } = await mountPeriodSelect(new Date(2025, 0, 31));
      unit.set('month');

      await openSelect();
      await selectOption(/febbraio/i);

      await expect
        .element(page.getByTestId('focused-date'))
        .toHaveAttribute('data-focused', '2025-2-28');
    });
  });
});
