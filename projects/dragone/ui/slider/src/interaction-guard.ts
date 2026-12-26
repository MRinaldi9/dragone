import { booleanAttribute, Directive, input } from '@angular/core';
import { injectSliderState } from 'ng-primitives/slider';
import { listener } from 'ng-primitives/state';

import { injectElementRef } from '@dragone/ui/utils';

/**
 * Internal guard composed on `drgn-slider`: stops `keydown` and `pointerdown` in the capture phase
 * on the host while the slider is readonly or disabled.
 */
@Directive({
  selector: '[drgnSliderInteractionGuard]'
})
export class SliderInteractionGuard {
  /** Whether the slider is readonly. @default false */
  readonly readonly = input(false, { transform: booleanAttribute });

  readonly #host = injectElementRef<HTMLElement>();
  readonly #sliderState = injectSliderState();

  // `readonly` has no primitive equivalent, so capture-phase guards stop the primitive and the
  // lateral controls before they can change the value.
  readonly #blockInteraction = (event: Event): void => {
    if (this.readonly() || this.#sliderState().disabled()) {
      event.stopPropagation();
    }
  };

  constructor() {
    listener(this.#host, 'keydown', this.#blockInteraction, { config: { capture: true } });
    listener(this.#host, 'pointerdown', this.#blockInteraction, { config: { capture: true } });
  }
}
