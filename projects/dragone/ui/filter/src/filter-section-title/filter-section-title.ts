import { Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { faSolidCircleInfo } from '@ng-icons/font-awesome/solid';
import { NgpPopover, NgpPopoverTrigger } from 'ng-primitives/popover';

import { TestId, Theme } from '@dragone/ui/utils';

/**
 * Heading of a filter section: renders the title and, when a popover title or description is given,
 * an info button that opens the explanation in a portaled popover.
 */
@Component({
  selector: 'drgn-filter-section-title',
  imports: [NgIcon, NgpPopover, NgpPopoverTrigger, TestId],
  templateUrl: './filter-section-title.html',
  styleUrl: './filter-section-title.css',
  providers: [provideIcons({ faSolidCircleInfo })],
  host: { class: 'drgn-filter-section-title' },
  hostDirectives: [{ directive: Theme, inputs: ['theme'] }]
})
export class FilterSectionTitle {
  /** The section heading text. */
  readonly title = input.required<string>();
  /**
   * Heading shown in the info popover; omit it to render only `popoverDescription`.
   *
   * @default undefined
   */
  readonly popoverTitle = input<string>();
  /**
   * Explanation shown in the info popover; without it and `popoverTitle` no info button is
   * rendered.
   *
   * @default undefined
   */
  readonly popoverDescription = input<string>();
  /**
   * Accessible name of the info button.
   *
   * @default 'Informazioni sulla sezione'
   */
  readonly infoButtonLabel = input('Informazioni sulla sezione');

  protected readonly hasPopover = computed(
    () => Boolean(this.popoverTitle()) || Boolean(this.popoverDescription())
  );
}
