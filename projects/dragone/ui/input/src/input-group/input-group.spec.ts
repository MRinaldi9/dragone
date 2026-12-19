import { Component } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { userEvent } from 'vitest/browser';

import { InputText } from '../input-text/input-text';
import { InputGroup } from './input-group';

@Component({
  imports: [InputGroup, InputText],
  template: `
    <drgn-input-group data-testid="input-group">
      <input drgnInputText placeholder="Cerca" />
    </drgn-input-group>
  `
})
class TestHostProjectedInput {}

describe(InputGroup, () => {
  async function mountInputGroup() {
    const { locator } = await render(TestHostProjectedInput);

    return {
      locator,
      input: locator.getByPlaceholder('Cerca'),
      group: locator.getByTestId('input-group')
    };
  }

  it('stretches the input across the group and drops its native frame', async () => {
    const { input } = await mountInputGroup();

    await expect.element(input).toBeVisible();

    const inputStyle = getComputedStyle(input.element());
    expect(inputStyle.flexGrow).toBe('1');
    expect(inputStyle.borderTopWidth).toBe('0px');
    expect(inputStyle.paddingLeft).toBe('0px');
  });

  it('does not show the keyboard focus ring when the input is focused by pointer', async () => {
    const { input, group } = await mountInputGroup();

    await input.click();

    await expect.element(input).toHaveFocus();
    expect(getComputedStyle(group.element()).boxShadow).toBe('none');
  });

  it('shows the keyboard focus ring when the input is reached with Tab', async () => {
    const { input, group } = await mountInputGroup();

    await userEvent.tab();

    await expect.element(input).toHaveFocus();
    await expect.poll(() => getComputedStyle(group.element()).boxShadow).not.toBe('none');
  });
});
