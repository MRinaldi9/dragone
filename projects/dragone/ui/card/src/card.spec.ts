import { Component, input, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import type { LayoutType } from '@dragone/ui/utils';

import { Card, type CardType } from './card';
import { CardBody } from './card-body/card-body';
import { CardFooter } from './card-footer/card-footer';
import { CardHeader } from './card-header/card-header';
import { CardTag } from './card-tag/card-tag';
import { CardText } from './card-text/card-text';
import { CardTitle } from './card-title/card-title';

@Component({
  imports: [Card, CardBody, CardHeader, CardFooter, CardTag, CardText, CardTitle],
  template: `
    <drgn-card data-testid="card" [type]="type()" [layout]="layout()" [theme]="theme()">
      <drgn-card-body data-testid="body">
        <drgn-card-header data-testid="header">
          <drgn-card-tag slot="leading">Categoria</drgn-card-tag>
          <span slot="trailing">13 Nov 2021</span>
        </drgn-card-header>
        <p drgn-card-title>Title</p>
        <drgn-card-text>Card body content</drgn-card-text>
      </drgn-card-body>
      <drgn-card-footer data-testid="footer">
        <button>Action</button>
      </drgn-card-footer>
    </drgn-card>
  `
})
class TestHostCard {
  type = input<CardType>('portrait');
  layout = input<LayoutType>('desktop');
  theme = input<'light' | 'dark'>('light');
}

describe(Card, () => {
  async function mountCard() {
    const type = signal<CardType>('portrait');
    const layout = signal<LayoutType>('desktop');
    const theme = signal<'light' | 'dark'>('light');

    const { locator } = await render(TestHostCard, { inputs: { type, layout, theme } });

    return { locator, type, layout, theme };
  }

  it('renders with the default portrait type and desktop layout', async () => {
    const { locator } = await mountCard();
    const card = locator.getByTestId('card');

    await expect.element(card).toHaveAttribute('data-type', 'portrait');
    await expect.element(card).toHaveAttribute('data-layout', 'desktop');
  });

  it('reflects the type on the host', async () => {
    const { locator, type } = await mountCard();

    type.set('landscape');

    await expect.element(locator.getByTestId('card')).toHaveAttribute('data-type', 'landscape');
  });

  it('reflects the layout on the host', async () => {
    const { locator, layout } = await mountCard();

    layout.set('mobile');

    await expect.element(locator.getByTestId('card')).toHaveAttribute('data-layout', 'mobile');
  });

  it('propagates type and layout to body, header and footer', async () => {
    const { locator, type, layout } = await mountCard();

    type.set('process');
    layout.set('mobile');

    await expect.element(locator.getByTestId('body')).toHaveAttribute('data-type', 'process');
    await expect.element(locator.getByTestId('body')).toHaveAttribute('data-layout', 'mobile');
    await expect.element(locator.getByTestId('header')).toHaveAttribute('data-type', 'process');
    await expect.element(locator.getByTestId('header')).toHaveAttribute('data-layout', 'mobile');
    await expect.element(locator.getByTestId('footer')).toHaveAttribute('data-type', 'process');
    await expect.element(locator.getByTestId('footer')).toHaveAttribute('data-layout', 'mobile');
  });

  it('applies the dark theme via data-theme', async () => {
    const { locator, theme } = await mountCard();

    theme.set('dark');

    await expect.element(locator.getByTestId('card')).toHaveAttribute('data-theme', 'dark');
  });

  it('projects content', async () => {
    const { locator } = await mountCard();

    await expect.element(locator.getByText('Categoria')).toBeVisible();
    await expect.element(locator.getByText('13 Nov 2021')).toBeVisible();
    await expect.element(locator.getByText('Title')).toBeVisible();
    await expect.element(locator.getByText('Card body content')).toBeVisible();
    await expect.element(locator.getByRole('button', { name: 'Action' })).toBeVisible();
  });
});
