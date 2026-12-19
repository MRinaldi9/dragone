import { signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { LoaderOverlay } from './loader-overlay';

async function mountLoaderOverlay() {
  const label = signal('Caricamento in corso');

  const { fixture, locator } = await render(LoaderOverlay, { inputs: { label } });

  return { fixture, locator, label };
}

describe(LoaderOverlay, () => {
  it('renders the spinner with the forwarded label', async () => {
    const { locator } = await mountLoaderOverlay();

    await expect
      .element(locator.getByRole('status', { name: 'Caricamento in corso' }))
      .toBeVisible();
  });

  it('falls back to the default name when the forwarded label is empty', async () => {
    const { locator, label } = await mountLoaderOverlay();

    label.set('');

    await expect
      .element(locator.getByRole('status', { name: 'Caricamento in corso' }))
      .toBeVisible();
  });

  it('locks the page scroll while mounted and restores it on destroy', async () => {
    const { fixture, locator } = await mountLoaderOverlay();

    await expect.element(locator.getByRole('status')).toBeVisible();
    expect(document.body.style.overflow).toBe('hidden');

    fixture.destroy();

    expect(document.body.style.overflow).toBe('');
  });
});
