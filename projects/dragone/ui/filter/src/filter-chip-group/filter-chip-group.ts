import { Component, input } from '@angular/core';

import { Theme } from '@dragone/ui/utils';

/** How a `FilterChipGroup` lays out its chips: wrapping rows or a single scrolling row. */
export type FilterChipOverflow = 'wrap' | 'scroll';

/**
 * Horizontal group for projected `drgnChipSelected` filters: wraps onto multiple rows by default
 * and switches to one horizontally scrollable row with `overflow="scroll"`.
 */
@Component({
  selector: 'drgn-filter-chip-group',
  template: '<ng-content />',
  styleUrl: './filter-chip-group.css',
  host: {
    role: 'group',
    '[attr.aria-label]': 'ariaLabel() ?? null',
    '[attr.data-overflow]': 'overflow()'
  },
  hostDirectives: [{ directive: Theme, inputs: ['theme'] }]
})
export class FilterChipGroup {
  /**
   * Layout of the chip row: `wrap` grows vertically, `scroll` stays on one scrollable line.
   *
   * @default 'wrap'
   */
  readonly overflow = input<FilterChipOverflow>('wrap');
  /**
   * Accessible name of the group; omit it when a surrounding section title already names it.
   *
   * @default undefined
   */
  readonly ariaLabel = input<string>();
}
