import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';

import { Checkbox } from '@dragone/ui/checkbox';

import { Field } from '../field';
import { FieldDescription } from './field-description';

@Component({
  imports: [Checkbox, Field, FormField],
  template: `
    <drgn-field label="Accept" description="Please accept">
      <drgn-checkbox [formField]="form.accepted" />
    </drgn-field>
  `
})
class FieldHost {
  readonly form = form(signal({ accepted: false }), schema => {
    required(schema.accepted, { message: 'This field is required' });
  });
}

describe(FieldDescription, () => {
  it('describes the control with the field description', async () => {
    const { locator } = await render(FieldHost);
    const control = locator.getByRole('checkbox');
    const description = locator.getByText('Please accept');

    await expect.element(description).toBeInTheDocument();

    await expect
      .poll(() => control.element().getAttribute('aria-describedby'))
      .toContain(description.element().id);
  });
});
