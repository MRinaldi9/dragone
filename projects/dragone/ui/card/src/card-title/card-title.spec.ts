import { Component, input, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { CardTitle, type AriaLevel } from './card-title';

@Component({
  imports: [CardTitle],
  template: `
    <p drgn-card-title [asHeading]="asHeading()" [headingLevel]="headingLevel()">Title</p>
  `
})
class TestHostCardTitle {
  asHeading = input(false);
  headingLevel = input<AriaLevel>(3);
}

@Component({
  imports: [CardTitle],
  template: ` <h3><a drgn-card-title href="/target" [asHeading]="asHeading()">Title</a></h3> `
})
class TestHostCardTitleLink {
  asHeading = input(false);
}

describe(CardTitle, () => {
  async function mountCardTitle() {
    const asHeading = signal(false);
    const headingLevel = signal<AriaLevel>(3);

    const { locator } = await render(TestHostCardTitle, { inputs: { asHeading, headingLevel } });

    return { locator, asHeading };
  }

  async function mountCardTitleLink() {
    const asHeading = signal(false);

    const { locator } = await render(TestHostCardTitleLink, { inputs: { asHeading } });

    return { locator, asHeading };
  }

  it('renders as plain text by default', async () => {
    const { locator } = await mountCardTitle();

    await expect.element(locator).toHaveTextContent('Title');
    await expect.element(locator.getByRole('heading')).not.toBeInTheDocument();
  });

  it('exposes the title as a heading when asHeading is true', async () => {
    const { locator, asHeading } = await mountCardTitle();

    asHeading.set(true);

    await expect.element(locator.getByRole('heading', { name: 'Title' })).toBeVisible();
    await expect.element(locator.getByRole('heading')).toHaveAttribute('aria-level', '3');
  });

  it('renders as a link when applied to an anchor', async () => {
    const { locator } = await mountCardTitleLink();
    const link = locator.getByRole('link', { name: 'Title' });

    await expect.element(link).toBeVisible();
    await expect.element(link).toHaveAttribute('href', '/target');
  });

  it('keeps link semantics on anchors even when asHeading is true', async () => {
    const { locator, asHeading } = await mountCardTitleLink();

    asHeading.set(true);

    const link = locator.getByRole('link', { name: 'Title' });
    await expect.element(link).toBeVisible();
    await expect.element(link).not.toHaveAttribute('role');
    await expect.element(link).not.toHaveAttribute('aria-level');
  });
});
