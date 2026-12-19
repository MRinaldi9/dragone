import { signal } from '@angular/core';
import { faSolidCircleCheck, faSolidCircleInfo } from '@ng-icons/font-awesome/solid';
import { render } from '@wismaz/vitest-browser-angular';

import type { StatusType } from '@dragone/ui/utils';

import { Alert } from './alert';

async function mountAlert() {
  const status = signal<StatusType>('info');
  const titleAsHeading = signal(false);
  const ctaText = signal('');
  const title = signal('Test Alert');
  const ctaClick = vi.fn<() => void>();

  const { locator } = await render(Alert, {
    inputs: { status, titleAsHeading, ctaText, title },
    outputs: { ctaClick }
  });

  return { locator, status, titleAsHeading, ctaText, ctaClick };
}

describe(Alert, () => {
  it('renders the title and exposes it as a heading when titleAsHeading is set', async () => {
    const { locator, titleAsHeading } = await mountAlert();

    await expect.element(locator.getByRole('paragraph')).toHaveTextContent('Test Alert');

    titleAsHeading.set(true);

    await expect.element(locator.getByRole('heading', { name: 'Test Alert' })).toBeVisible();
  });

  it('shows the default icon for the info status', async () => {
    const { locator } = await mountAlert();

    await expect.element(locator.getByTestId('alert-icon')).toContainHTML(faSolidCircleInfo);
  });

  it('swaps the icon when the status changes to success', async () => {
    const { locator, status } = await mountAlert();

    status.set('success');

    await expect.element(locator.getByTestId('alert-icon')).toContainHTML(faSolidCircleCheck);
  });

  it('emits ctaClick when the call-to-action button is clicked', async () => {
    const { locator, ctaText, ctaClick } = await mountAlert();

    await expect.element(locator.getByRole('button', { name: 'Click me' })).not.toBeInTheDocument();

    ctaText.set('Click me');
    const button = locator.getByRole('button', { name: 'Click me' });
    await expect.element(button).toBeInTheDocument();

    await button.click();

    expect(ctaClick).toHaveBeenCalledWith(expect.anything());
  });
});
