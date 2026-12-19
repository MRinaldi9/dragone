import { Component, input, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { Layout, type LayoutType } from './layout';

@Component({
  imports: [Layout],
  template: ` <div data-testid="layout" [drgnLayout]="layout()"></div> `
})
class TestHostComponent {
  layout = input<LayoutType>('desktop');
}

describe(Layout, () => {
  it('defaults to desktop', async () => {
    const { getByTestId } = await render(TestHostComponent);

    await expect.element(getByTestId('layout')).toHaveAttribute('data-layout', 'desktop');
  });

  it('changes from desktop to mobile', async () => {
    const layout = signal<LayoutType>('desktop');
    const { getByTestId } = await render(TestHostComponent, { inputs: { layout } });

    await expect.element(getByTestId('layout')).toHaveAttribute('data-layout', 'desktop');

    layout.set('mobile');

    await expect.element(getByTestId('layout')).toHaveAttribute('data-layout', 'mobile');
  });
});
