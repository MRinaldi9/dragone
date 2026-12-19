import { Component, input, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { Spinner, type SpinnerSize } from './spinner';

@Component({
  imports: [Spinner],
  template: ` <drgn-spinner [label]="label()" [size]="size()" /> `
})
class TestHostComponent {
  readonly label = input('Caricamento in corso');
  readonly size = input<SpinnerSize>('medium');
}

async function mountSpinner() {
  const label = signal('Caricamento in corso');
  const size = signal<SpinnerSize>('medium');

  const { locator } = await render(TestHostComponent, { inputs: { label, size } });

  return { locator, label, size };
}

describe(Spinner, () => {
  it('exposes a status role with the accessible name', async () => {
    const { locator } = await mountSpinner();

    await expect
      .element(locator.getByRole('status', { name: 'Caricamento in corso' }))
      .toBeVisible();
  });

  it('updates the accessible name when the label changes', async () => {
    const { locator, label } = await mountSpinner();

    label.set('Salvataggio bozza');

    await expect.element(locator.getByRole('status', { name: 'Salvataggio bozza' })).toBeVisible();
  });

  it('falls back to the default name when the label is empty or blank', async () => {
    const { locator, label } = await mountSpinner();

    label.set('');
    await expect
      .element(locator.getByRole('status', { name: 'Caricamento in corso' }))
      .toBeVisible();

    label.set('   ');
    await expect
      .element(locator.getByRole('status', { name: 'Caricamento in corso' }))
      .toBeVisible();
  });

  it('exposes the default medium size', async () => {
    const { locator } = await mountSpinner();

    await expect.element(locator.getByRole('status')).toHaveAttribute('data-size', 'medium');
  });

  it('scales with the size input', async () => {
    const { locator, size } = await mountSpinner();
    const spinner = locator.getByRole('status');

    size.set('small');

    await expect.element(spinner).toHaveAttribute('data-size', 'small');
    await expect.poll(() => getComputedStyle(spinner.element()).width).toBe('32px');
  });

  it('hides the decorative artwork from assistive technologies', async () => {
    const { locator } = await mountSpinner();

    await expect
      .element(locator.getByTestId('spinner-rotor'))
      .toHaveAttribute('aria-hidden', 'true');
    await expect.element(locator.getByTestId('spinner-ring')).toBeInTheDocument();
    await expect.element(locator.getByTestId('spinner-head')).toBeInTheDocument();
  });
});
