import { Component, input, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { userEvent } from 'vitest/browser';

import { RadioItem } from '../radio-item/radio-item';
import { RadioGroup } from './radio-group';

@Component({
  imports: [RadioGroup, RadioItem],
  template: `
    <drgn-radio-group orientation="vertical" [disabled]="disabled()" [readonly]="readonly()">
      <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
      <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
      <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
    </drgn-radio-group>
  `
})
class RadioGroupTest {
  disabled = input(false);
  readonly = input(false);
}

async function mountRadioGroup() {
  const disabled = signal(false);
  const readonly = signal(false);

  const { locator } = await render(RadioGroupTest, { inputs: { disabled, readonly } });

  return { locator, disabled, readonly };
}

describe(RadioGroup, () => {
  it('focuses and selects the first radio item on keyboard navigation', async () => {
    const { locator } = await mountRadioGroup();
    const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });

    await userEvent.tab();

    await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');
    await expect.element(firstItem).toHaveFocus();
  });

  it('focuses and selects the next radio item with ArrowDown', async () => {
    const { locator } = await mountRadioGroup();
    const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });

    await userEvent.tab();
    await userEvent.keyboard('[ArrowDown]');

    await expect.element(secondItem).toHaveAttribute('aria-checked', 'true');
    await expect.element(secondItem).toHaveFocus();
  });

  it('does not change selection when disabled', async () => {
    const { locator, disabled } = await mountRadioGroup();
    const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });

    disabled.set(true);
    await expect.element(firstItem).toHaveAttribute('aria-disabled', 'true');

    await userEvent.tab();

    await expect.element(firstItem).toHaveAttribute('aria-checked', 'false');
  });

  it('does not change selection when readonly', async () => {
    const { locator, readonly } = await mountRadioGroup();
    const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });

    readonly.set(true);
    await expect.element(firstItem).toHaveAttribute('readonly');

    await userEvent.tab();

    await expect.element(firstItem).toHaveAttribute('aria-checked', 'false');
  });
});
