import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { render } from '@wismaz/vitest-browser-angular';

import { Breadcrumb } from './breadcrumb';
import type { BreadcrumbItemConfig } from './breadcrumb-item/breadcrumb-item';

describe(Breadcrumb, () => {
  const trail: BreadcrumbItemConfig[] = [
    { label: 'home', routerLink: '/' },
    { label: 'category', routerLink: '/category' },
    { label: 'subcategory', routerLink: '/category/subcategory' },
    { label: 'products', routerLink: '/category/subcategory/products' },
    { label: 'items', routerLink: '/category/subcategory/products/items' },
    { label: 'item1', routerLink: '/category/subcategory/products/items/item1' },
    { label: 'details' }
  ];

  async function mountBreadcrumb() {
    const breadcrumbs = signal<BreadcrumbItemConfig[]>([]);

    const { locator } = await render(Breadcrumb, {
      inputs: { breadcrumbs },
      providers: [provideRouter([])]
    });

    return { locator, breadcrumbs };
  }

  it('renders nothing when breadcrumbs is empty', async () => {
    const { locator } = await mountBreadcrumb();

    await expect.element(locator.getByRole('listitem')).not.toBeInTheDocument();
  });

  it('renders ancestors as links and the current page as text', async () => {
    const { locator, breadcrumbs } = await mountBreadcrumb();

    breadcrumbs.set([
      { label: 'home', routerLink: '/' },
      { label: 'products', routerLink: '/products' },
      { label: 'item' }
    ]);

    const links = locator.getByRole('link');
    await expect.element(links).toHaveLength(2);
    await expect.element(links.nth(0)).toHaveTextContent('home');
    await expect.element(links.nth(1)).toHaveTextContent('products');

    await expect.element(locator.getByText('item')).toHaveAttribute('aria-current', 'page');
  });

  it('collapses to first, ellipsis and last item when more than 6 items', async () => {
    const { locator, breadcrumbs } = await mountBreadcrumb();

    breadcrumbs.set(trail);

    const listitems = locator.getByRole('listitem');
    await expect.element(listitems).toHaveLength(3);
    await expect.element(listitems.nth(0)).toHaveTextContent('home');
    await expect.element(listitems.nth(2)).toHaveTextContent('details');

    await expect.element(locator.getByRole('button')).toBeInTheDocument();
  });

  it('expands breadcrumbs when the ellipsis is clicked', async () => {
    const { locator, breadcrumbs } = await mountBreadcrumb();

    breadcrumbs.set(trail);
    await locator.getByRole('button').click();

    await expect.element(locator.getByRole('listitem')).toHaveLength(7);
    await expect.element(locator.getByText('details')).toHaveAttribute('aria-current', 'page');
    await expect.element(locator).toHaveClass('expanded');
  });
});
