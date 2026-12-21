import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, model } from '@angular/core';

import { injectLayoutState, injectThemeState, Layout, TestId, Theme } from '@dragone/ui/utils';

import { FilterDrawer } from '../filter-drawer/filter-drawer';

/**
 * Filter sidebar topology: renders its projected content as an inline region on the desktop layout
 * and moves it into the filter drawer on the mobile layout.
 */
@Component({
  selector: 'drgn-filter-sidebar',
  imports: [FilterDrawer, NgTemplateOutlet, TestId],
  templateUrl: './filter-sidebar.html',
  styleUrl: './filter-sidebar.css',
  host: {
    // WCAG 4.1.2: on the mobile layout the inline region is hidden, so the landmark goes with it.
    '[attr.role]': 'isDesktop() ? "region" : null',
    '[attr.aria-label]': 'isDesktop() ? title() : null'
  },
  hostDirectives: [
    { directive: Theme, inputs: ['theme'] },
    { directive: Layout, inputs: ['drgnLayout:layout'] }
  ]
})
export class FilterSidebar {
  /**
   * The sidebar title, rendered above the inline body and used as the region accessible name.
   *
   * @default 'Filtri'
   */
  readonly title = input('Filtri');
  /**
   * Whether the mobile drawer is open. Two-way: `[(mobileOpen)]` tracks the drawer as it closes.
   *
   * @default false
   */
  readonly mobileOpen = model(false);
  /**
   * Accessible name of the mobile drawer close button.
   *
   * @default 'Chiudi'
   */
  readonly closeButtonLabel = input('Chiudi');

  readonly #layoutState = injectLayoutState();
  protected readonly themeState = injectThemeState();

  protected readonly isDesktop = computed(() => this.#layoutState().layout() === 'desktop');
  protected readonly currentLayout = computed(() => this.#layoutState().layout());
}
