/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';

import { Checkbox } from './checkbox';

function setupForm() {
  @Component({
    imports: [FormField, Checkbox],
    template: `
      <drgn-checkbox [formField]="field" />
      <span data-testid="form-value">{{ field().value() }}</span>
    `
  })
  class FormCmp {
    readonly field = form(signal(false));
  }

  return render(FormCmp);
}

describe(Checkbox, () => {
  it('starts unchecked', async () => {
    const checked = signal(false);
    const { locator } = await render(Checkbox, { inputs: { checked } as any });

    await expect.element(locator).toHaveAttribute('aria-checked', 'false');
  });

  it('applies the disabled state', async () => {
    const disabled = signal(false);
    const { locator } = await render(Checkbox, { inputs: { disabled } as any });

    await expect.element(locator).not.toHaveAttribute('data-disabled');

    disabled.set(true);

    await expect.element(locator).toHaveAttribute('data-disabled');
  });

  it('toggles the checked state on click', async () => {
    const { locator } = await render(Checkbox);

    await expect.element(locator).not.toBeChecked();
    await locator.click();
    await expect.element(locator).toBeChecked();

    await expect.element(locator).toHaveAttribute('aria-checked', 'true');
  });

  describe('forms integration', () => {
    it('starts unchecked in the form', async () => {
      const { locator } = await setupForm();

      await expect.element(locator.getByRole('checkbox')).not.toBeChecked();
      await expect.element(locator.getByTestId('form-value')).toHaveTextContent('false');
    });

    it('updates the form value on click', async () => {
      const { locator } = await setupForm();

      await locator.getByRole('checkbox').click();

      await expect.element(locator.getByRole('checkbox')).toBeChecked();
      await expect.element(locator.getByTestId('form-value')).toHaveTextContent('true');
    });
  });
});
