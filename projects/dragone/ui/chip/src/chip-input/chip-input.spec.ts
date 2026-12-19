import { signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { userEvent } from 'vitest/browser';

import { ChipInput } from './chip-input';

const validSvgIcon =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>';

describe(ChipInput, () => {
  async function mountChipInput() {
    const label = signal('Test Chip');
    const disabled = signal(false);
    const removeAriaLabel = signal<string | undefined>(undefined);
    const remove = vi.fn<() => void>();

    const { locator } = await render(ChipInput, {
      inputs: { label, disabled, removeAriaLabel },
      outputs: { remove }
    });

    return { locator, label, disabled, removeAriaLabel, remove };
  }

  async function mountChipInputWithIcon() {
    const label = signal('Test Chip');

    const { locator } = await render(ChipInput, {
      inputs: { label, icon: signal(validSvgIcon) }
    });

    return { locator };
  }

  it('renders the label', async () => {
    const { locator } = await mountChipInput();

    await expect.element(locator.getByText('Test Chip')).toBeInTheDocument();
  });

  it('builds the default remove aria-label from the label', async () => {
    const { locator } = await mountChipInput();

    await expect
      .element(locator.getByRole('button'))
      .toHaveAttribute('aria-label', 'Remove Test Chip');
  });

  it('emits remove when the close button is clicked', async () => {
    const { locator, remove } = await mountChipInput();

    await locator.getByRole('button').click();

    expect(remove).toHaveBeenCalledOnce();
  });

  it('updates the rendered label and aria-label reactively', async () => {
    const { locator, label } = await mountChipInput();

    label.set('Nuova chip');

    await expect.element(locator.getByText('Nuova chip')).toBeInTheDocument();
    await expect
      .element(locator.getByRole('button'))
      .toHaveAttribute('aria-label', 'Remove Nuova chip');
  });

  it('prioritizes removeAriaLabel over the default', async () => {
    const { locator, removeAriaLabel } = await mountChipInput();

    removeAriaLabel.set('Elimina chip');

    await expect.element(locator.getByRole('button')).toHaveAttribute('aria-label', 'Elimina chip');
  });

  it('disables the close button and marks the host as disabled', async () => {
    const { locator, disabled } = await mountChipInput();

    disabled.set(true);

    await expect.element(locator.getByRole('button')).toBeDisabled();
    await expect.element(locator).toHaveAttribute('data-disabled');
  });

  it('keeps remove from firing while the close button is disabled', async () => {
    const { locator, disabled, remove } = await mountChipInput();

    disabled.set(true);

    await expect.element(locator.getByRole('button')).toBeDisabled();
    expect(remove).not.toHaveBeenCalled();
  });

  it('renders the leading icon hidden from the accessibility tree', async () => {
    const { locator } = await mountChipInputWithIcon();

    await expect
      .element(locator.getByTestId('leading-icon'))
      .toHaveAttribute('aria-hidden', 'true');
  });

  it('does not render the leading icon when none is provided', async () => {
    const { locator } = await mountChipInput();

    await expect.element(locator.getByTestId('leading-icon')).not.toBeInTheDocument();
  });

  it('focuses the close button with the keyboard', async () => {
    const { locator } = await mountChipInput();

    await userEvent.tab();

    await expect.element(locator.getByRole('button')).toHaveFocus();
  });

  it('sets the host tabindex so the chip is not a tab stop', async () => {
    const { locator } = await mountChipInput();

    await expect.element(locator).toHaveAttribute('tabindex', '-1');
  });
});
