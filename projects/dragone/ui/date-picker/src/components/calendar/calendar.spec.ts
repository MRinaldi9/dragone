import { Component, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { ngpDatePicker, provideDatePickerState } from 'ng-primitives/date-picker';
import { page } from 'vitest/browser';

import { provideDragoneDatePickerConfig } from '../../providers/date-picker-config';
import {
  datePickerDragoneStateFactory,
  provideDatePickerDragoneState
} from '../../state/date-picker-state';
import type { IETFLanguageTag } from '../../utils/guards';
import { Calendar } from './calendar';

@Component({
  imports: [Calendar],
  template: `<drgn-calendar />`,
  providers: [
    provideDatePickerState(),
    provideDragoneDatePickerConfig(),
    provideDatePickerDragoneState({ inherit: false })
  ]
})
class CalendarTestHost {
  readonly state = ngpDatePicker<Date>({});

  constructor() {
    datePickerDragoneStateFactory({
      locale: signal<IETFLanguageTag | undefined>(undefined),
      options: signal<Intl.DateTimeFormatOptions | undefined>(undefined),
      keepInvalid: signal(true),
      showToday: signal(true)
    });
  }
}

describe(Calendar, () => {
  it('renders the day grid with its weekday headers', async () => {
    await render(CalendarTestHost);

    await expect.element(page.getByRole('columnheader')).toHaveLength(7);
    await expect.element(page.getByRole('button', { name: /^\d+$/ }).first()).toBeVisible();
  });
});
