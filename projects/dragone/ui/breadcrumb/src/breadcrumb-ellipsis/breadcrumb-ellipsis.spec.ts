import { render } from '@wismaz/vitest-browser-angular';

import { BreadcrumbEllipsis } from './breadcrumb-ellipsis';

describe(BreadcrumbEllipsis, () => {
  it('renders a button labelled Expand breadcrumbs', async () => {
    const { locator } = await render(BreadcrumbEllipsis);

    await expect.element(locator.getByRole('button', { name: 'Expand breadcrumbs' })).toBeVisible();
  });

  it('emits openBreadcrumb when the button is clicked', async () => {
    const openBreadcrumb = vi.fn<() => void>();
    const { locator } = await render(BreadcrumbEllipsis, { outputs: { openBreadcrumb } });

    await locator.getByRole('button', { name: 'Expand breadcrumbs' }).click();

    expect(openBreadcrumb).toHaveBeenCalledOnce();
  });
});
