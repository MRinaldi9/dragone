import {
  Component,
  DestroyRef,
  Injector,
  TemplateRef,
  effect,
  inject,
  input,
  model,
  viewChild
} from '@angular/core';
import { NgpDialogManager, type NgpDialogRef } from 'ng-primitives/dialog';

import { TestId, type LayoutType, type ThemeType } from '@dragone/ui/utils';

import { FilterDrawerPanel } from '../filter-drawer-panel/filter-drawer-panel';

/**
 * Filter drawer topology: portals its projected content as a modal dialog on the trailing edge.
 * `[(open)]` stays in sync when the drawer closes itself (close button, escape).
 */
@Component({
  selector: 'drgn-filter-drawer',
  imports: [FilterDrawerPanel, TestId],
  template: `
    <ng-template #actionsTpl>
      <ng-content select="drgn-filter-actions" />
    </ng-template>
    <ng-template #content>
      <drgn-filter-drawer-panel
        drgnTestId="filter-drawer-overlay"
        [title]="title()"
        [closeButtonLabel]="closeButtonLabel()"
        [theme]="theme()"
        [layout]="layout()"
        [actions]="actionsTemplate()"
      >
        <ng-content />
      </drgn-filter-drawer-panel>
    </ng-template>
  `,
  styleUrl: './filter-drawer.css'
})
export class FilterDrawer {
  /**
   * Whether the drawer is open. Two-way: `[(open)]` keeps the consumer's signal in sync when the
   * drawer closes itself.
   *
   * @default false
   */
  readonly open = model(false);
  /**
   * The drawer title; it becomes the dialog accessible name.
   *
   * @default 'Filtri'
   */
  readonly title = input('Filtri');
  /**
   * Accessible name of the close icon button.
   *
   * @default 'Chiudi'
   */
  readonly closeButtonLabel = input('Chiudi');
  /**
   * The layout the drawer renders for; `mobile` narrows the panel and its padding.
   *
   * @default 'desktop'
   */
  readonly layout = input<LayoutType>('desktop');
  /**
   * The color theme of the drawer.
   *
   * @default undefined
   */
  readonly theme = input<ThemeType | undefined>(undefined);

  private readonly content = viewChild.required('content', { read: TemplateRef });
  private readonly actionsTemplate = viewChild.required('actionsTpl', { read: TemplateRef });
  private readonly manager = inject(NgpDialogManager);
  private readonly injector = inject(Injector);
  private ref: NgpDialogRef | null = null;

  constructor() {
    effect(() => {
      const shouldOpen = this.open();
      if (shouldOpen && !this.ref) {
        this.openDialog();
      } else if (!shouldOpen && this.ref) {
        this.ref.close();
      }
    });

    // The dialog is portaled outside this component's view: without this it would outlive its
    // owner (e.g. when a route destroys the host while the drawer is open).
    inject(DestroyRef).onDestroy(() => this.ref?.close());
  }

  private openDialog(): void {
    const ref = this.manager.open(this.content(), {
      injector: this.injector,
      // The filter drawer is always modal: the scrim blocks the background interactions.
      modal: true
    });

    this.ref = ref;
    // `closed` fires as soon as the close starts (before the exit animation), so the two-way
    // binding never reports an open drawer that is already gone.
    ref.closed.subscribe(() => {
      this.ref = null;
      this.open.set(false);
    });
  }
}
