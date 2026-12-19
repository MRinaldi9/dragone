import { signal } from '@angular/core';
import { renderDirective } from '@wismaz/vitest-browser-angular';

import { Busy } from './busy';

async function mountBusy() {
  const busy = signal(false);

  const { getByTestId } = await renderDirective(Busy, {
    template: ` <div data-testid="region" [drgnBusy]="busy()"></div> `,
    hostProps: { busy }
  });

  return { getByTestId, busy };
}

describe(Busy, () => {
  it('leaves the region interactive by default', async () => {
    const { getByTestId } = await mountBusy();
    const region = getByTestId('region');

    await expect.element(region).toHaveAttribute('aria-busy', 'false');
    await expect.element(region).not.toHaveAttribute('inert');
  });

  it('blocks the region while busy', async () => {
    const { getByTestId, busy } = await mountBusy();

    busy.set(true);

    const region = getByTestId('region');
    await expect.element(region).toHaveAttribute('aria-busy', 'true');
    await expect.element(region).toHaveAttribute('inert');
  });

  it('unblocks the region when busy resolves', async () => {
    const { getByTestId, busy } = await mountBusy();
    const region = getByTestId('region');

    busy.set(true);
    await expect.element(region).toHaveAttribute('aria-busy', 'true');

    busy.set(false);
    await expect.element(region).toHaveAttribute('aria-busy', 'false');
    await expect.element(region).not.toHaveAttribute('inert');
  });

  it('treats a bare attribute as busy', async () => {
    const { getByTestId } = await renderDirective(Busy, {
      template: ` <div data-testid="bare" drgnBusy></div> `
    });
    const bare = getByTestId('bare');

    await expect.element(bare).toHaveAttribute('aria-busy', 'true');
    await expect.element(bare).toHaveAttribute('inert');
  });
});
