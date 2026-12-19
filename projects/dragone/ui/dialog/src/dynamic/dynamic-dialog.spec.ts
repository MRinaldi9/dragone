import { Component, Injector, input, output, signal } from '@angular/core';
import {
  faSolidCircleCheck,
  faSolidCircleExclamation,
  faSolidCircleInfo,
  faSolidTriangleExclamation
} from '@ng-icons/font-awesome/solid';
import { render } from '@wismaz/vitest-browser-angular';
import { firstValueFrom } from 'rxjs';
import { page, userEvent } from 'vitest/browser';

import { Button } from '@dragone/ui/button';

import type { DynamicDialogRef } from '../models/dialog.model';
import { DynamicDialog, injectDynamicDialogRef } from './dynamic-dialog';

// Top-left corner of the fullscreen scrim: the panel is centered, so a click there lands on
// the overlay itself, not on the dialog. `x`/`y` are the locator API's key names.
// oxlint-disable id-length
const scrimCorner = { x: 2, y: 2 };
// oxlint-enable id-length

@Component({
  selector: 'drgn-dialog-test-body',
  imports: [Button],
  template: `
    <p data-testid="dialog-body-text">{{ message() }}</p>
    <button drgnButton type="button" (click)="confirm(true)">Conferma</button>
    <button drgnButton type="button" semantic="secondary" (click)="confirm(false)">Annulla</button>
    <button drgnButton type="button" semantic="ghost" (click)="selected.emit('item-42')">
      Seleziona
    </button>
    <button drgnButton type="button" (click)="refReady.emit(dialogRef)">Mostra ref</button>
  `
})
class TestBody {
  readonly message = input('initial');
  readonly selected = output<string>();
  readonly refReady = output<DynamicDialogRef<boolean>>();
  readonly dialogRef = injectDynamicDialogRef<boolean>();

  confirm(result: boolean): void {
    this.dialogRef.close(result);
  }
}

@Component({
  selector: 'drgn-dialog-test-host',
  template: ''
})
class TestHost {}

describe(DynamicDialog, () => {
  async function mountDynamicDialog() {
    const { inject: injectFromFixture } = await render(TestHost);
    const dialog = injectFromFixture(DynamicDialog);
    const injector = injectFromFixture(Injector);

    return { dialog, injector };
  }

  it('renders the skeleton with title, description and the body component', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, {
      injector,
      title: 'Pubblica questo articolo?',
      description: "L'azione è irreversibile."
    });

    await expect
      .element(page.getByRole('dialog', { name: 'Pubblica questo articolo?' }))
      .toBeInTheDocument();
    await expect.element(page.getByText("L'azione è irreversibile.")).toBeInTheDocument();
    await expect.element(page.getByTestId('dialog-body-text')).toHaveTextContent('initial');
  });

  it('renders the default info icon and small size for a neutral dialog', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, { injector, title: 'Finestra di dialogo' });

    await expect.element(page.getByTestId('dialog-status-icon')).toContainHTML(faSolidCircleInfo);

    await expect.element(page.getByRole('dialog')).toHaveAttribute('data-size', 'small');
    await expect.element(page.getByRole('dialog')).not.toHaveAttribute('data-status');
  });

  it('renders the status icon and data-status per status', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, {
      injector,
      title: 'Finestra di dialogo',
      status: 'warning'
    });

    await expect
      .element(page.getByTestId('dialog-status-icon'))
      .toContainHTML(faSolidCircleExclamation);

    await expect.element(page.getByRole('dialog')).toHaveAttribute('data-status', 'warning');
  });

  it('renders the danger triangle icon per the dialog design (swapped versus Alert)', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, {
      injector,
      title: 'Finestra di dialogo',
      status: 'danger'
    });

    await expect
      .element(page.getByTestId('dialog-status-icon'))
      .toContainHTML(faSolidTriangleExclamation);
  });

  it('renders the success icon (no dialog variant in the design, aligned with Alert)', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, {
      injector,
      title: 'Finestra di dialogo',
      status: 'success'
    });

    await expect.element(page.getByTestId('dialog-status-icon')).toContainHTML(faSolidCircleCheck);
  });

  it('applies the large size variant', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, { injector, title: 'Finestra di dialogo', size: 'large' });

    await expect.element(page.getByRole('dialog')).toHaveAttribute('data-size', 'large');
  });

  it('propagates signal inputs to the body while the dialog stays open', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    const message = signal('first');
    dialog.open(TestBody, {
      injector,
      title: 'Finestra di dialogo',
      inputs: { message }
    });

    await expect.element(page.getByTestId('dialog-body-text')).toHaveTextContent('first');
    message.set('second');
    await expect.element(page.getByTestId('dialog-body-text')).toHaveTextContent('second');
  });

  it('applies plain input values to the body', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, {
      injector,
      title: 'Finestra di dialogo',
      inputs: { message: 'valore statico' }
    });

    await expect.element(page.getByTestId('dialog-body-text')).toHaveTextContent('valore statico');
  });

  it('forwards body outputs to the config listeners', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    const selected = vi.fn<(value: unknown) => void>();
    dialog.open(TestBody, {
      injector,
      title: 'Finestra di dialogo',
      outputs: { selected }
    });

    await page.getByRole('button', { name: 'Seleziona' }).click();

    expect(selected).toHaveBeenCalledWith('item-42');
  });

  it('hands the body the same ref instance returned by open()', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    const refReady = vi.fn<(ref: DynamicDialogRef<boolean>) => void>();
    const ref = dialog.open<boolean>(TestBody, {
      injector,
      title: 'Finestra di dialogo',
      outputs: { refReady }
    });

    await page.getByRole('button', { name: 'Mostra ref' }).click();

    expect(refReady).toHaveBeenCalledOnce();
    expect(refReady.mock.calls[0][0]).toBe(ref);
  });

  it('closes from the body with a typed result and emits it', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    const ref = dialog.open<boolean>(TestBody, {
      injector,
      title: 'Finestra di dialogo'
    });
    // Subscribe before closing: `afterClosed` completes on close, and firstValueFrom on an
    // already-completed subject throws EmptyError.
    const result = firstValueFrom(ref.afterClosed);

    await page.getByRole('button', { name: 'Conferma' }).click();

    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await expect(result).resolves.toBeTruthy();
  });

  it('closes from the close button', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    const ref = dialog.open(TestBody, { injector, title: 'Finestra di dialogo' });
    const result = firstValueFrom(ref.closed);

    await page.getByRole('button', { name: 'Chiudi' }).click();

    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await expect(result).resolves.toBeUndefined();
  });

  it('closes on escape', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, { injector, title: 'Finestra di dialogo' });

    await userEvent.keyboard('{Escape}');

    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes on scrim click', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, { injector, title: 'Finestra di dialogo' });

    // Click a corner of the fullscreen scrim: the panel is centered, so the pointer lands
    // on the overlay itself, not on the dialog.
    await page.getByTestId('dialog-overlay').click({ position: scrimCorner });

    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('stays open on scrim click when closeOnOutsideClick is false', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, {
      injector,
      title: 'Finestra di dialogo',
      closeOnOutsideClick: false
    });

    await page.getByTestId('dialog-overlay').click({ position: scrimCorner });

    await expect.element(page.getByRole('dialog')).toBeInTheDocument();
  });

  it('renders a non-modal dialog without scrim and with aria-modal false', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    dialog.open(TestBody, { injector, title: 'Finestra di dialogo', modal: false });

    await expect.element(page.getByTestId('dialog-overlay')).toHaveAttribute('data-modal', 'false');
    const overlay = page.getByTestId('dialog-overlay').element() as HTMLElement;
    expect(getComputedStyle(overlay).backgroundColor).toBe('rgba(0, 0, 0, 0)');

    await expect.element(page.getByRole('dialog')).toHaveAttribute('aria-modal', 'false');
  });

  it('blocks user-initiated closing while disableClose is set', async () => {
    const { dialog, injector } = await mountDynamicDialog();
    const ref = dialog.open(TestBody, { injector, title: 'Finestra di dialogo' });
    ref.disableClose = true;

    await page.getByRole('button', { name: 'Chiudi' }).click();
    await expect.element(page.getByRole('dialog')).toBeInTheDocument();

    // Programmatic closing is not affected by disableClose.
    await ref.close();
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });
});
