/* eslint-disable @typescript-eslint/no-explicit-any */
// oxlint-disable typescript/no-explicit-any
import { Component, input, signal } from '@angular/core';
import { disabled, form, FormField, hidden, readonly } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';
import { page, userEvent } from 'vitest/browser';

import { Switch } from './switch';

async function mountSwitch() {
  const readonlyInput = signal(false);
  const hiddenInput = signal(false);
  const disabledInput = signal(false);
  const touch = vi.fn<() => void>();

  const rendered = await render(Switch, {
    inputs: { readonly: readonlyInput, hidden: hiddenInput, disabled: disabledInput } as any,
    outputs: { touch }
  });

  return {
    locator: rendered.locator,
    readonly: readonlyInput,
    hidden: hiddenInput,
    disabled: disabledInput,
    touch
  };
}

async function mountSwitchForm() {
  const isDisabled = signal(false);
  const isReadonly = signal(false);
  const isHidden = signal(false);

  @Component({
    imports: [FormField, Switch],
    template: `
      <drgn-switch [formField]="field" />
      <span data-testid="form-value" [attr.data-value]="field().value() ? 'on' : 'off'"></span>
      <span
        data-testid="form-disabled"
        [attr.data-state]="field().disabled() ? 'on' : 'off'"
      ></span>
      <span
        data-testid="form-readonly"
        [attr.data-state]="field().readonly() ? 'on' : 'off'"
      ></span>
      <span data-testid="form-hidden" [attr.data-state]="field().hidden() ? 'on' : 'off'"></span>
    `
  })
  class FormCmp {
    readonly isDisabled = input(false);
    readonly isReadonly = input(false);
    readonly isHidden = input(false);
    readonly field = form(signal(false), path => {
      disabled(path, { when: this.isDisabled });
      readonly(path, { when: this.isReadonly });
      hidden(path, { when: this.isHidden });
    });
  }

  const rendered = await render(FormCmp, { inputs: { isDisabled, isReadonly, isHidden } });

  return {
    locator: rendered.locator,
    isDisabled,
    isReadonly,
    isHidden
  };
}

describe(Switch, () => {
  it('toggles checked state on click', async () => {
    const { locator } = await mountSwitch();

    await expect.element(locator).toHaveAttribute('aria-checked', 'false');
    await locator.click();
    await expect.element(locator).toHaveAttribute('aria-checked', 'true');
  });

  it('emits the touch output on blur', async () => {
    const { touch } = await mountSwitch();

    await userEvent.tab();
    expect(touch).not.toHaveBeenCalled();

    await userEvent.tab();
    expect(touch).toHaveBeenCalledOnce();
  });

  it('marks the switch readonly when the readonly input is true', async () => {
    const { locator, readonly } = await mountSwitch();

    readonly.set(true);

    await expect.element(locator).toHaveAttribute('data-readonly');
    await expect.element(locator).toHaveAttribute('aria-checked', 'false');
  });

  it('hides the switch when the hidden input is true', async () => {
    const { locator, hidden } = await mountSwitch();

    hidden.set(true);

    await expect.element(locator).toHaveAttribute('data-hidden');
    await expect.element(locator).not.toBeInViewport();
  });

  it('marks the switch disabled when the disabled input is true', async () => {
    const { locator, disabled } = await mountSwitch();

    await expect.element(locator).toHaveAttribute('aria-disabled', 'false');
    disabled.set(true);
    await expect.element(locator).toHaveAttribute('aria-disabled', 'true');
  });

  describe('form integration', () => {
    it('updates the form value on toggle', async () => {
      const { locator } = await mountSwitchForm();
      const switchElement = locator.getByRole('switch');

      await expect.element(switchElement).toHaveAttribute('aria-checked', 'false');
      await expect.element(page.getByTestId('form-value')).toHaveAttribute('data-value', 'off');

      await switchElement.click();

      await expect.element(switchElement).toHaveAttribute('aria-checked', 'true');
      await expect.element(page.getByTestId('form-value')).toHaveAttribute('data-value', 'on');
    });

    it('disables the switch through the form API', async () => {
      const { locator, isDisabled } = await mountSwitchForm();
      const switchElement = locator.getByRole('switch');

      await expect.element(switchElement).toHaveAttribute('aria-disabled', 'false');
      await expect.element(page.getByTestId('form-disabled')).toHaveAttribute('data-state', 'off');

      isDisabled.set(true);

      await expect.element(switchElement).toHaveAttribute('aria-disabled', 'true');
      await expect.element(page.getByTestId('form-disabled')).toHaveAttribute('data-state', 'on');
    });

    it('marks the switch readonly through the form API', async () => {
      const { locator, isReadonly } = await mountSwitchForm();
      const switchElement = locator.getByRole('switch');

      await expect.element(switchElement).not.toHaveAttribute('data-readonly');
      await expect.element(page.getByTestId('form-readonly')).toHaveAttribute('data-state', 'off');

      isReadonly.set(true);

      await expect.element(switchElement).toHaveAttribute('data-readonly');
      await expect.element(page.getByTestId('form-readonly')).toHaveAttribute('data-state', 'on');
    });

    it('hides the switch through the form API', async () => {
      const { locator, isHidden } = await mountSwitchForm();
      const switchElement = locator.getByRole('switch');
      // Resolved while visible: a hidden element leaves the accessibility tree.
      const switchHandle = switchElement.element();

      await expect.element(switchElement).not.toHaveAttribute('data-hidden');
      await expect.element(page.getByTestId('form-hidden')).toHaveAttribute('data-state', 'off');

      isHidden.set(true);

      await expect.element(page.getByTestId('form-hidden')).toHaveAttribute('data-state', 'on');
      await expect.poll(() => switchHandle.checkVisibility()).toBe(false);
    });
  });
});
