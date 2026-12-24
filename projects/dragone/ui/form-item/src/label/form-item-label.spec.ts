import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';

import { Checkbox } from '@dragone/ui/checkbox';

import { FormItem } from '../form-item';
import { FormItemLabel } from './form-item-label';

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

describe(FormItemLabel, () => {
  it('gives the control an accessible name from the form item label', async () => {
    const { locator } = await render(FormItemHost);

    await expect.element(locator.getByRole('checkbox', { name: /Accept/ })).toBeInTheDocument();
  });
});
