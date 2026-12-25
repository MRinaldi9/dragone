import { booleanAttribute, contentChildren, Directive, ElementRef, input } from '@angular/core';
import { injectRadioGroupState } from 'ng-primitives/radio';
import { listener } from 'ng-primitives/state';

import { injectElementRef } from '@dragone/ui/utils';

import { RadioItem } from '../radio-item/radio-item';

/**
 * Internal guard composed on a radio group: blocks selection in the capture phase while readonly
 * and keeps arrow-key focus movement across the projected items.
 */
@Directive({
  selector: '[drgnRadioGroupReadonlyGuard]'
})
export class RadioGroupReadonlyGuard {
  /** Whether the radio group is readonly. @default false */
  readonly readonly = input(false, { transform: booleanAttribute });

  readonly #host = injectElementRef<HTMLElement>();
  readonly #radioGroupState = injectRadioGroupState<unknown>();
  protected readonly radioItems = contentChildren<RadioItem, ElementRef<HTMLElement>>(RadioItem, {
    read: ElementRef
  });

  // Readonly blocks selection in the capture phase while focus movement stays intact.
  readonly #blockSelection = (event: Event): void => {
    if (this.readonly()) {
      event.stopPropagation();
    }
  };

  readonly #blockReadonlyKeydown = (event: KeyboardEvent): void => {
    if (!this.readonly()) {
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const orientation = this.#radioGroupState().orientation();
    // Readonly still allows focus movement on arrow keys the roving group ignores for this
    // orientation.
    const unhandled =
      orientation === 'vertical'
        ? event.key === 'ArrowLeft' || event.key === 'ArrowRight'
        : event.key === 'ArrowDown' || event.key === 'ArrowUp';
    if (unhandled) {
      event.preventDefault();
      event.stopPropagation();
      this.#focusSibling(event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1);
    }
  };

  constructor() {
    listener(this.#host, 'focus', this.#blockSelection, { config: { capture: true } });
    listener(this.#host, 'click', this.#blockSelection, { config: { capture: true } });
    listener(this.#host, 'keydown', this.#blockReadonlyKeydown, { config: { capture: true } });
  }

  #focusSibling(direction: 1 | -1): void {
    const items = this.radioItems().map(item => item.nativeElement);
    const active = document.activeElement;
    const index = items.findIndex(item => item === active);
    if (index === -1) {
      return;
    }
    for (let step = 1; step <= items.length; step += 1) {
      const candidate =
        items[(((index + direction * step) % items.length) + items.length) % items.length];
      if (candidate.getAttribute('aria-disabled') !== 'true') {
        candidate.focus();
        return;
      }
    }
  }
}
