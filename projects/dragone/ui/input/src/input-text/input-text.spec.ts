import { Component } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { InputText } from './input-text';

@Component({
  imports: [InputText],
  template: ` <input drgnInputText placeholder="Nome" /> `
})
class TestHostInputText {}

describe(InputText, () => {
  it('renders a text input', async () => {
    const { locator } = await render(TestHostInputText);
    const input = locator.getByPlaceholder('Nome');

    await expect.element(input).toBeVisible();
    await expect.element(input).toHaveAttribute('type', 'text');
  });
});
