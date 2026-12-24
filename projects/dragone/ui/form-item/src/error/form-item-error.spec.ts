import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';
import { userEvent, type Locator } from 'vitest/browser';

import { Checkbox } from '@dragone/ui/checkbox';

import { FormItem } from '../form-item';
import { FormItemError } from './form-item-error';

@Component({
  imports: [Checkbox, FormItem, FormField],
  template: `
    <drgn-form-item label="Accept">
      <drgn-checkbox [formField]="form.accepted" />
    </drgn-form-item>
  `
})
class FormItemHost {
  readonly form = form(signal({ accepted: false }), schema => {
    required(schema.accepted, { message: 'This field is required' });
  });
}

// Toggle twice so the value ends up invalid (false) again, then blur to mark it touched.
async function touchInvalid(control: Locator) {
  await control.click();
  await control.click();
  await userEvent.keyboard('{Tab}');
}

describe(FormItemError, () => {
  it('associates the rendered error with the control via aria-describedby', async () => {
    const { locator } = await render(FormItemHost);
    const control = locator.getByRole('checkbox');
    await touchInvalid(control);

    const alert = locator.getByRole('alert');

    await expect.element(alert).toHaveTextContent('This field is required');

    const error = alert.getByText('This field is required', { exact: true });

    await expect
      .poll(() => control.element().getAttribute('aria-describedby'))
      .toContain(error.element().id);
  });
});
