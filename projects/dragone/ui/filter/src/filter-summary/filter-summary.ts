import { Component, computed, input, output } from '@angular/core';

import { ChipInput } from '@dragone/ui/chip';
import { Layout, TestId, Theme } from '@dragone/ui/utils';

/** One selected filter, rendered as a removable chip in a `FilterSummary`. */
export interface FilterSummaryItem {
  /** Stable identifier used to track the chip in the list. */
  id: string;
  /** Text displayed inside the chip. */
  label: string;
  /** Optional SVG markup rendered as the chip icon. */
  icon?: string;
  /** Whether the chip remove button is disabled. */
  disabled?: boolean;
  /** Accessible name of the chip remove button, e.g. `Rimuovi Milano`. */
  removeAriaLabel?: string;
}

/**
 * Filter summary topology: renders one removable chip per selected filter, and hides the chip list
 * when nothing is selected.
 */
@Component({
  selector: 'drgn-filter-summary',
  imports: [ChipInput, TestId],
  templateUrl: './filter-summary.html',
  styleUrl: './filter-summary.css',
  // WCAG 4.1.3: the hidden attribute lives on the chip list, not on the host, so the status live
  // region keeps announcing additions and removals.
  host: {
    role: 'region',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.data-empty]': 'isEmpty() ? "" : null'
  },
  hostDirectives: [
    { directive: Theme, inputs: ['theme'] },
    { directive: Layout, inputs: ['drgnLayout:layout'] }
  ]
})
export class FilterSummary {
  /**
   * The selected filters, one chip each.
   *
   * @default [ ]
   */
  readonly items = input<readonly FilterSummaryItem[]>([]);
  /**
   * Accessible name of the summary region.
   *
   * @default 'Filtri selezionati'
   */
  readonly ariaLabel = input('Filtri selezionati');
  /** Emits the filter whose chip remove button was clicked. */
  readonly itemRemove = output<FilterSummaryItem>();

  protected readonly isEmpty = computed(() => this.items().length === 0);
  protected readonly statusLabel = computed(() => {
    const count = this.items().length;
    if (count === 0) {
      return 'Nessun filtro selezionato';
    }
    return count === 1 ? '1 filtro selezionato' : `${count} filtri selezionati`;
  });

  protected removeAriaLabelOf(item: FilterSummaryItem): string {
    return item.removeAriaLabel ?? `Rimuovi ${item.label}`;
  }
}
