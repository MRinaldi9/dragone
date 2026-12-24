import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';

import { Checkbox } from '@dragone/ui/checkbox';

import { FormItem } from '../form-item';
import { FormItemDescription } from './form-item-description';

@Component({
  imports: [Checkbox, FormItem, FormField],
  template: `
    <drgn-form-item label="Accept" description="Please accept">
      <drgn-checkbox [formField]="form.accepted" />
    </drgn-form-item>
  `
})
class FormItemHost {
  readonly form = form(signal({ accepted: false }), schema => {
    required(schema.accepted, { message: 'This field is required' });
  });
}

describe(FormItemDescription, () => {
  it('describes the control with the form item description', async () => {
    const { locator } = await render(FormItemHost);
    const control = locator.getByRole('checkbox');
    const description = locator.getByText('Please accept');

    await expect.element(description).toBeInTheDocument();

    await expect
      .poll(() => control.element().getAttribute('aria-describedby'))
      .toContain(description.element().id);
  });
});
