import { Component, computed, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { ngpDatePicker, provideDatePickerState } from 'ng-primitives/date-picker';
import { page } from 'vitest/browser';

import { setUpFastForward } from '@dragone/ui/tests/setup-timer-mode';

import { provideDragoneDatePickerConfig } from '../../providers/date-picker-config';
import {
  datePickerDragoneStateFactory,
  provideDatePickerDragoneState
} from '../../state/date-picker-state';
import type { IETFLanguageTag } from '../../utils/guards';
import { InputDatePicker } from './input-date-picker';

@Component({
  imports: [InputDatePicker],
  template: `
    <input date-picker />
    <span data-testid="selected-date" [attr.data-selected]="selectedDateKey()"></span>
  `,
  providers: [
    provideDatePickerState(),
    provideDragoneDatePickerConfig(),
    provideDatePickerDragoneState({ inherit: false })
  ]
})
class InputDatePickerTestHost {
  readonly state = ngpDatePicker<Date>({});

  protected readonly selectedDateKey = computed(() => {
    const date = this.state.date();
    if (!date) {
      return 'none';
    }
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  });

  constructor() {
    datePickerDragoneStateFactory({
      locale: signal<IETFLanguageTag | undefined>(undefined),
      options: signal<Intl.DateTimeFormatOptions | undefined>(undefined),
      keepInvalid: signal(true),
      showToday: signal(true)
    });
  }
}

describe(InputDatePicker, () => {
  it('renders the date input', async () => {
    await render(InputDatePickerTestHost);

    await expect.element(page.getByRole('combobox')).toBeVisible();
  });

  it('selects the parsed date when the user types a valid date', async () => {
    setUpFastForward();
    await render(InputDatePickerTestHost);

    // Type a valid date in the default it-IT format (dd/MM/yyyy).
    await page.getByRole('combobox').fill('15/03/2026');

    await expect
      .element(page.getByTestId('selected-date'))
      .toHaveAttribute('data-selected', '2026-3-15');
  });
});
