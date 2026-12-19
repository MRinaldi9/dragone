import { Component, input, model, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';
import { userEvent } from 'vitest/browser';

import { ChipSelected } from './chip-selected';

@Component({
  imports: [ChipSelected],
  template: `
    <button drgn-chip-selected [disabled]="disabled()" [(checked)]="checked">
      {{ label() }}
    </button>
  `
})
class TestHostComponent {
  checked = model(false);
  disabled = input(false);
  label = input('Test');
}

describe(ChipSelected, () => {
  describe('standalone behavior', () => {
    async function mountChipSelected() {
      const checked = signal(false);
      const disabled = signal(false);
      const label = signal('Test');

      const { locator } = await render(TestHostComponent, {
        inputs: { checked, disabled, label }
      });

      return {
        locator,
        checked,
        disabled,
        button: locator.getByRole('button', { name: 'Test' })
      };
    }

    it('defaults to unselected', async () => {
      const { button } = await mountChipSelected();

      await expect.element(button).toHaveAttribute('aria-pressed', 'false');
    });

    it('toggles selected state on click', async () => {
      const { button, checked } = await mountChipSelected();

      await button.click();

      expect(checked()).toBeTruthy();
      await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    });

    it('toggles selected state programmatically', async () => {
      const { button, checked } = await mountChipSelected();

      checked.set(true);

      await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    });

    it('does not toggle when disabled', async () => {
      const { button, checked, disabled } = await mountChipSelected();

      disabled.set(true);
      await userEvent.keyboard('{Tab}');

      expect(checked()).toBeFalsy();
      await expect.element(button).not.toHaveAttribute('data-focus-visible');
      await expect.element(button).toHaveAttribute('aria-pressed', 'false');
    });

    it('exposes disabled state to the primitive', async () => {
      const { button, disabled } = await mountChipSelected();

      disabled.set(true);

      await expect.element(button).toHaveAttribute('data-disabled');
      await expect.element(button).toHaveAttribute('aria-disabled', 'true');
      await expect.element(button).toHaveAttribute('tabindex', '-1');
    });
  });

  describe('signal forms integration', () => {
    async function mountSignalForm() {
      const isDisabled = signal(false);

      @Component({
        imports: [FormField, ChipSelected],
        template: `
          <button #chip drgn-chip-selected [formField]="field">Test</button>
          <span data-testid="form-value">{{ field().value() }}</span>
          <span data-testid="form-touched">{{ field().touched() }}</span>
          <button data-testid="set-form-value" (click)="field().value.set(true)">On</button>
          <button data-testid="reset-form" (click)="field().reset()">Reset</button>
          <button data-testid="reset-form-to-false" (click)="field().reset(false)">
            Reset false
          </button>
          <button data-testid="focus-chip" (click)="chip.focus({ preventScroll: true })">
            Focus
          </button>
        `
      })
      class FormCmp {
        readonly isDisabled = input(false);
        readonly field = form(signal(false), path => {
          disabled(path, { when: () => this.isDisabled() });
        });
      }

      const { locator } = await render(FormCmp, { inputs: { isDisabled } });

      return {
        locator,
        isDisabled,
        button: locator.getByRole('button', { name: 'Test' }),
        formValue: locator.getByTestId('form-value'),
        formTouched: locator.getByTestId('form-touched')
      };
    }

    it('binds the initial form value', async () => {
      const { button, formValue } = await mountSignalForm();

      await expect.element(formValue).toHaveTextContent('false');
      await expect.element(button).toHaveAttribute('aria-pressed', 'false');
    });

    it('updates the form value on click', async () => {
      const { button, formValue } = await mountSignalForm();

      await button.click();

      await expect.element(formValue).toHaveTextContent('true');
      await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    });

    it('reflects a programmatic form value change', async () => {
      const { locator, button, formValue } = await mountSignalForm();

      await locator.getByTestId('set-form-value').click();

      await expect.element(formValue).toHaveTextContent('true');
      await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    });

    it('emits touch on blur', async () => {
      const { formTouched } = await mountSignalForm();

      await expect.element(formTouched).toHaveTextContent('false');

      await userEvent.tab();
      await userEvent.tab();

      await expect.element(formTouched).toHaveTextContent('true');
    });

    it('focuses the chip through the control contract', async () => {
      const { locator, button } = await mountSignalForm();
      const focusSpy = vi.spyOn(button.element(), 'focus');

      await locator.getByTestId('focus-chip').click();

      expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
      await expect.element(button).toHaveFocus();
    });

    it('resets the chip through the control contract', async () => {
      const { locator, button, formValue, formTouched } = await mountSignalForm();

      await button.click();

      await expect.element(formValue).toHaveTextContent('true');

      await locator.getByTestId('reset-form').click();

      await expect.element(formValue).toHaveTextContent('true');
      await expect.element(formTouched).toHaveTextContent('false');
      await expect.element(button).toHaveAttribute('aria-pressed', 'true');
    });

    it('restores the field value on reset with a value', async () => {
      const { locator, button, formValue } = await mountSignalForm();

      await button.click();

      await expect.element(formValue).toHaveTextContent('true');

      await locator.getByTestId('reset-form-to-false').click();

      await expect.element(formValue).toHaveTextContent('false');
      await expect.element(button).toHaveAttribute('aria-pressed', 'false');
    });

    it('disables the chip when the field is disabled', async () => {
      const { button, formValue, isDisabled } = await mountSignalForm();

      await expect.element(button).not.toHaveAttribute('data-disabled');

      isDisabled.set(true);

      await expect.element(button).toHaveAttribute('data-disabled');

      // A real click cannot reach a disabled control, so the event is dispatched directly.
      button.element().dispatchEvent(new MouseEvent('click', { bubbles: true }));

      await expect.element(formValue).toHaveTextContent('false');
    });
  });

  describe('reactive forms interop', () => {
    async function mountReactiveForm(isDisabled = false) {
      const control = new FormControl(
        { value: false, disabled: isDisabled },
        { nonNullable: true }
      );

      @Component({
        imports: [ChipSelected, ReactiveFormsModule],
        template: ` <button drgn-chip-selected [formControl]="control">Test</button> `
      })
      class ReactiveFormHost {
        readonly control = control;
      }

      const { locator } = await render(ReactiveFormHost);

      return { control, button: locator.getByRole('button', { name: 'Test' }) };
    }

    it('toggles the form control on click', async () => {
      const { control, button } = await mountReactiveForm();

      await button.click();

      expect(control.value).toBe(true);
    });

    it('disables the form control', async () => {
      const { control } = await mountReactiveForm(true);

      expect(control.disabled).toBe(true);

      control.enable();

      expect(control.disabled).toBe(false);
    });
  });
});
