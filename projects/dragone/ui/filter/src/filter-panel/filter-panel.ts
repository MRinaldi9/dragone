import { Component, effect, input, output, untracked } from '@angular/core';
import {
  injectCollapsibleState,
  NgpCollapsible,
  NgpCollapsibleContent
} from 'ng-primitives/collapsible';
import { uniqueId } from 'ng-primitives/utils';

import { Layout, TestId, Theme } from '@dragone/ui/utils';

/** The background surface behind the filter panel content. */
export type FilterPanelSurface = 'subtle' | 'base';

/**
 * Inline filter panel topology: a collapsible shell that projects any filter content (typically a
 * `TabContainer`) into a disclosure. Bind `[(open)]` to track the state, or call `toggle()`.
 */
@Component({
  selector: 'drgn-filter-panel',
  imports: [NgpCollapsibleContent, TestId],
  templateUrl: './filter-panel.html',
  styleUrl: './filter-panel.css',
  host: {
    '[attr.data-surface]': 'surface()'
  },
  hostDirectives: [
    {
      directive: NgpCollapsible,
      inputs: ['ngpCollapsibleDisabled:disabled']
    },
    { directive: Theme, inputs: ['theme'] },
    { directive: Layout, inputs: ['drgnLayout:layout'] }
  ]
})
export class FilterPanel {
  /**
   * The id of the collapsible content region; reference it from the control that toggles the panel.
   *
   * @default uniqueId('drgn-filter-panel-content')
   */
  readonly contentId = input(uniqueId('drgn-filter-panel-content'));
  /**
   * The background surface behind the panel content: `subtle` for a tinted shell, `base` for the
   * plain surface.
   *
   * @default 'subtle'
   */
  readonly surface = input<FilterPanelSurface>('subtle');
  /**
   * Whether the panel content is expanded; leave it unset to let `defaultOpen` seed the state.
   *
   * @default undefined
   */
  readonly open = input<boolean>();
  /**
   * Whether the panel starts expanded when `open` is not bound.
   *
   * @default false
   */
  readonly defaultOpen = input(false);
  /** Emits the new open state when `toggle()` changes it. */
  readonly openChange = output<boolean>();

  readonly #collapsibleState = injectCollapsibleState();

  constructor() {
    // The primitive is driven uncontrolled so `toggle()` can expand a panel whose consumer never
    // writes the bound value back; a later `open` change still wins over the internal state.
    effect(() => {
      const open = this.open();
      const defaultOpen = untracked(() => this.defaultOpen());
      untracked(() => this.#collapsibleState().setOpen(open ?? defaultOpen, { emit: false }));
    });
  }

  /** Toggles the panel between its open and closed states; ignored while disabled. */
  toggle(): void {
    const state = this.#collapsibleState();
    if (state.disabled()) {
      return;
    }
    const open = !state.open();
    state.setOpen(open);
    this.openChange.emit(open);
  }
}
