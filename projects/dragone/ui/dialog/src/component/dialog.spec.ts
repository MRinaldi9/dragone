import { Component, input, model, signal } from '@angular/core';
import { faSolidCircleExclamation } from '@ng-icons/font-awesome/solid';
import { render } from '@wismaz/vitest-browser-angular';
import { page, userEvent } from 'vitest/browser';

import type { StatusType } from '@dragone/ui/utils';

import type { DialogSize } from '../models/dialog.model';
import { Dialog } from './dialog';

@Component({
  selector: 'drgn-dialog-declarative-host',
  imports: [Dialog],
  template: `
    <drgn-dialog
      title="Titolo finestra di dialogo"
      description="Descrizione della finestra"
      [size]="size()"
      [status]="status()"
      [modal]="modal()"
      [(open)]="open"
    >
      <p data-testid="dialog-content">Contenuto proiettato</p>
    </drgn-dialog>
  `
})
class DeclarativeHost {
  readonly open = model(false);
  readonly size = input<DialogSize>('small');
  readonly status = input<StatusType>('neutral');
  readonly modal = input(true);
}

describe(Dialog, () => {
  async function mountDialog() {
    const open = signal(false);
    const size = signal<DialogSize>('small');
    const status = signal<StatusType>('neutral');
    const modal = signal(true);

    const { locator, fixture } = await render(DeclarativeHost, {
      inputs: { open, size, status, modal }
    });

    return { locator, fixture, open, size, status, modal };
  }

  it('renders the projected content and the title when open becomes true', async () => {
    const { open } = await mountDialog();
    expect(page.getByRole('dialog').elements()).toHaveLength(0);

    open.set(true);

    await expect
      .element(page.getByRole('dialog', { name: 'Titolo finestra di dialogo' }))
      .toBeInTheDocument();
    await expect
      .element(page.getByTestId('dialog-content'))
      .toHaveTextContent('Contenuto proiettato');
    await expect.element(page.getByText('Descrizione della finestra')).toBeInTheDocument();
  });

  it('forwards the panel inputs', async () => {
    const { open, size, status } = await mountDialog();

    size.set('large');
    status.set('warning');
    open.set(true);

    await expect.element(page.getByRole('dialog')).toHaveAttribute('data-size', 'large');
    await expect.element(page.getByRole('dialog')).toHaveAttribute('data-status', 'warning');
    await expect
      .element(page.getByTestId('dialog-status-icon'))
      .toContainHTML(faSolidCircleExclamation);
  });

  it('closes and writes back to the two-way binding from the close button', async () => {
    const { open } = await mountDialog();

    open.set(true);
    await expect.element(page.getByRole('dialog')).toBeInTheDocument();

    await page.getByRole('button', { name: 'Chiudi' }).click();

    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await expect.poll(() => open()).toBe(false);
  });

  it('closes and writes back to the two-way binding on escape', async () => {
    const { open } = await mountDialog();

    open.set(true);
    await expect.element(page.getByRole('dialog')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await expect.poll(() => open()).toBe(false);
  });

  it('opens and closes from the consumer binding', async () => {
    const { open } = await mountDialog();

    open.set(true);
    await expect.element(page.getByRole('dialog')).toBeInTheDocument();

    open.set(false);
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders a non-modal dialog without scrim and with aria-modal false', async () => {
    const { open, modal } = await mountDialog();

    modal.set(false);
    open.set(true);

    await expect.element(page.getByTestId('dialog-overlay')).toHaveAttribute('data-modal', 'false');
    await expect.element(page.getByRole('dialog')).toHaveAttribute('aria-modal', 'false');
  });

  it('closes its dialog when the host is destroyed', async () => {
    const { open, fixture } = await mountDialog();

    open.set(true);
    await expect.element(page.getByRole('dialog')).toBeInTheDocument();

    fixture.destroy();

    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });
});
