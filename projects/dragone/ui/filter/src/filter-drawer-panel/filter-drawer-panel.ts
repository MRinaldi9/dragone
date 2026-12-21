import { NgTemplateOutlet } from '@angular/common';
import { Component, TemplateRef, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { faSolidXmark } from '@ng-icons/font-awesome/solid';
import { NgpDialog, NgpDialogOverlay, NgpDialogRef, NgpDialogTitle } from 'ng-primitives/dialog';

import { Button } from '@dragone/ui/button';
import { Layout, TestId, Theme, injectThemeState } from '@dragone/ui/utils';

/**
 * Private Component: the filter drawer's dialog panel (scrim, title, close button and projected
 * body) used by `FilterDrawer`. Never exported.
 */
@Component({
  selector: 'drgn-filter-drawer-panel',
  imports: [NgTemplateOutlet, NgIcon, NgpDialog, NgpDialogTitle, Button, TestId],
  templateUrl: './filter-drawer-panel.html',
  styleUrl: './filter-drawer-panel.css',
  providers: [provideIcons({ faSolidXmark })],
  hostDirectives: [
    NgpDialogOverlay,
    { directive: Theme, inputs: ['theme'] },
    { directive: Layout, inputs: ['drgnLayout:layout'] }
  ]
})
export class FilterDrawerPanel {
  /** The drawer title; it becomes the panel heading and the dialog accessible name. */
  readonly title = input.required<string>();
  /**
   * Accessible name of the close icon button.
   *
   * @default 'Chiudi'
   */
  readonly closeButtonLabel = input('Chiudi');
  /**
   * Template rendered in the drawer footer, typically the consumer's `drgn-filter-actions`.
   *
   * @default undefined
   */
  readonly actions = input<TemplateRef<unknown>>();

  readonly #dialogRef = inject(NgpDialogRef);
  protected readonly themeState = injectThemeState();

  protected close(): void {
    if (this.#dialogRef.disableClose) {
      return;
    }
    this.#dialogRef.close();
  }
}
