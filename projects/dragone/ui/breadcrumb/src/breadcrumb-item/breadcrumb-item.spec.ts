import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { faSolidHouse } from '@ng-icons/font-awesome/solid';
import { render } from '@wismaz/vitest-browser-angular';

import type { BreadcrumbItemConfig } from '../breadcrumb.model';
import { BreadcrumbItem } from './breadcrumb-item';

describe(BreadcrumbItem, () => {
  async function mountBreadcrumbItem() {
    const breadcrumbConfiguration = signal<BreadcrumbItemConfig>({
      label: 'Home',
      routerLink: '/',
      icon: faSolidHouse
    });

    const { locator } = await render(BreadcrumbItem, {
      inputs: { breadcrumbConfiguration },
      providers: [provideRouter([])]
    });

    return { locator, breadcrumbConfiguration };
  }

  it('renders the icon and label as a link', async () => {
    const { locator } = await mountBreadcrumbItem();

    await expect.element(locator.getByRole('link')).toHaveTextContent('Home');
    await expect.element(locator.getByTestId('breadcrumb-icon')).toBeVisible();
  });

  it('shows the current page as text with aria-current', async () => {
    const { locator, breadcrumbConfiguration } = await mountBreadcrumbItem();

    breadcrumbConfiguration.set({ label: 'Current page' });

    await expect.element(locator.getByText('Current page')).toHaveAttribute('aria-current', 'page');
  });
});
