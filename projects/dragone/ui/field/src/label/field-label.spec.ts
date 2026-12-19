import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';

import { Checkbox } from '@dragone/ui/checkbox';

import { Field } from '../field';
import { FieldLabel } from './field-label';

@Component({
  imports: [Checkbox, Field, FormField],
  template: `
    <drgn-field label="Accept">
      <drgn-checkbox [formField]="form.accepted" />
    </drgn-field>
  `
})
class FieldHost {
  readonly form = form(signal({ accepted: false }), schema => {
    required(schema.accepted, { message: 'This field is required' });
  });
}

describe(FieldLabel, () => {
  it('gives the control an accessible name from the field label', async () => {
    const { locator } = await render(FieldHost);

    await expect.element(locator.getByRole('checkbox', { name: /Accept/ })).toBeInTheDocument();
  });
});
