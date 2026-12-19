import { signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import type { StatusType } from '@dragone/ui/utils';

import { Tag } from './tag';

describe(Tag, () => {
  it('has role status', async () => {
    const { locator } = await render(Tag);
    await expect.element(locator).toHaveAttribute('role', 'status');
  });

  it('has no aria-label by default', async () => {
    const { locator } = await render(Tag);
    await expect.element(locator).not.toHaveAttribute('aria-label');
  });

  it('omits data-status for the default neutral status', async () => {
    const { locator } = await render(Tag);
    await expect.element(locator).not.toHaveAttribute('data-status');
  });

  it('updates data-status when the status input changes', async () => {
    const status = signal<StatusType>('neutral');
    const { locator } = await render(Tag, { inputs: { status } });

    await expect.element(locator).not.toHaveAttribute('data-status');
    status.set('success');

    await expect.element(locator).toHaveAttribute('data-status', 'success');
  });

  it('updates aria-label when the ariaLabel input changes', async () => {
    const ariaLabel = signal<string | undefined>(undefined);
    const { locator } = await render(Tag, { inputs: { ariaLabel } });

    await expect.element(locator).not.toHaveAttribute('aria-label');
    ariaLabel.set('New Aria Label');

    await expect.element(locator).toHaveAttribute('aria-label', 'New Aria Label');
  });
});
