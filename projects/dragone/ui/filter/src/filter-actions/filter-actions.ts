import { booleanAttribute, Component, input, output } from '@angular/core';

import { Button } from '@dragone/ui/button';
import { Layout, TestId, Theme } from '@dragone/ui/utils';

/**
 * Filter action bar topology: a secondary reset button and a primary apply button, both opt-out
 * through their disabled inputs.
 */
@Component({
  selector: 'drgn-filter-actions',
  imports: [Button, TestId],
  templateUrl: './filter-actions.html',
  styleUrl: './filter-actions.css',
  hostDirectives: [
    { directive: Theme, inputs: ['theme'] },
    { directive: Layout, inputs: ['drgnLayout:layout'] }
  ]
})
export class FilterActions {
  /**
   * Label of the primary apply button.
   *
   * @default 'Applica filtri'
   */
  readonly applyLabel = input('Applica filtri');
  /**
   * Label of the secondary reset button.
   *
   * @default 'Elimina filtri'
   */
  readonly resetLabel = input('Elimina filtri');
  /**
   * Whether the apply button is disabled.
   *
   * @default false
   */
  readonly applyDisabled = input(false, { transform: booleanAttribute });
  /**
   * Whether the reset button is disabled.
   *
   * @default false
   */
  readonly resetDisabled = input(false, { transform: booleanAttribute });
  /** Emits when the apply button is clicked. */
  readonly apply = output<void>();
  /** Emits when the reset button is clicked. */
  readonly resetFilters = output<void>();
}
