import { Component, input } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { TemporalAdapter } from '@dragone/ui/temporal-adapter';

import { DatePicker } from './date-picker';
import { provideDragoneDatePickerConfig } from './providers/date-picker-config';

const isWeekend = (date: Temporal.PlainDateTime) => date.dayOfWeek === 6 || date.dayOfWeek === 7;

// Day-of-month of the nearest date to `date` that is not disabled.
function nearestEnabledDay(
  date: Temporal.PlainDateTime,
  isDisabled: (date: Temporal.PlainDateTime) => boolean
): number {
  if (!isDisabled(date)) {
    return date.day;
  }
  for (let offset = 1; ; offset += 1) {
    const previous = date.subtract({ days: offset });
    const next = date.add({ days: offset });
    if (!isDisabled(previous)) {
      return previous.day;
    }
    if (!isDisabled(next)) {
      return next.day;
    }
  }
}

// State of the day button carrying the roving tabindex, i.e. the grid's focused date.
function rovingDayState(dayButtons: HTMLElement[]): { day: number; disabled: boolean } {
  const focused = dayButtons.find(button => button.getAttribute('tabindex') === '0');
  return {
    day: Number(focused?.textContent),
    disabled: focused?.hasAttribute('disabled') ?? true
  };
}

@Component({
  imports: [DatePicker],
  template: `<drgn-date-picker [dateDisabled]="dateDisabled()" />`,
  providers: [provideDragoneDatePickerConfig({ adapter: TemporalAdapter })]
})
class DatePickerTest {
  readonly dateDisabled = input.required<(date: Temporal.PlainDateTime) => boolean>();
}

async function mountDatePicker() {
  const dateDisabled = vi.fn<(date: Temporal.PlainDateTime) => boolean>(isWeekend);
  const rendered = await render(DatePickerTest, { inputs: { dateDisabled } });
  return { ...rendered, dateDisabled };
}

describe(DatePicker, () => {
  it('renders the calendar trigger button', async () => {
    const { getByRole } = await render(DatePicker, {
      providers: [provideDragoneDatePickerConfig({ adapter: TemporalAdapter })]
    });

    await expect.element(getByRole('button', { name: 'Scegli Data' })).toBeVisible();
  });

  it('calls dateDisabled for each rendered day when the calendar popover opens', async () => {
    const { getByRole, dateDisabled } = await mountDatePicker();

    await getByRole('button', { name: 'Scegli Data' }).click();

    await expect.element(getByRole('button', { name: /^\d+$/ }).first()).toBeVisible();

    expect(dateDisabled).toHaveBeenCalledWith(expect.any(Temporal.PlainDateTime));
  });

  it('moves the focused date to the nearest enabled date when today is disabled', async () => {
    const { getByRole } = await mountDatePicker();

    await getByRole('button', { name: 'Scegli Data' }).click();
    await expect.element(getByRole('button', { name: /^\d+$/ }).first()).toBeVisible();

    // The roving tabindex is applied in `afterNextRender`, so poll for the focused day button.
    const expectedDay = nearestEnabledDay(Temporal.Now.plainDateTimeISO(), isWeekend);
    await expect
      .poll(() => rovingDayState(getByRole('button', { name: /^\d+$/ }).elements()))
      .toEqual({ day: expectedDay, disabled: false });
  });

  it('keeps focus inside the popover when the focused date is disabled', async () => {
    const { getByRole } = await mountDatePicker();

    await getByRole('button', { name: 'Scegli Data' }).click();
    await expect.element(getByRole('button', { name: /^\d+$/ }).first()).toBeVisible();

    // Every focusable of the calendar popover: the day grid plus the navigation and period controls.
    const calendarFocusables = () => [
      ...getByRole('button', { name: /^\d+$/ }).elements(),
      ...getByRole('button', { name: 'previous month' }).elements(),
      ...getByRole('button', { name: 'next month' }).elements(),
      ...getByRole('combobox').elements()
    ];

    await expect
      .poll(() => calendarFocusables().includes(document.activeElement as HTMLElement))
      .toBe(true);
  });
});
