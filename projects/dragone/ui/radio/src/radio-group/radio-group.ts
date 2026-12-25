import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  ElementRef,
  inject,
  input,
  output
} from '@angular/core';
import { FORM_FIELD, type ValidationError } from '@angular/forms/signals';
import { injectFormFieldState } from 'ng-primitives/form-field';
import { injectRadioGroupState, NgpRadioGroup } from 'ng-primitives/radio';

import { injectElementRef, toNativeElement } from '@dragone/ui/utils';

import { provideRadioGroupContext } from '../radio-group-context';
import { RadioItem } from '../radio-item/radio-item';
import { RadioGroupReadonlyGuard } from './readonly-guard';

@Component({
  selector: 'drgn-radio-group',
  template: ` <ng-content /> `,
  styleUrl: './radio-group.css',
  providers: [provideRadioGroupContext(RadioGroup)],
  host: {
    '(focusout)': 'onFocusOut($event)',
    '[style.--direction]': 'direction()',
    '[attr.readonly]': 'readonly() ? "" : null',
    '[attr.name]': 'name() ? name() : null',
    '[attr.hidden]': 'hidden() ? "" : null',
    '[attr.data-invalid]': 'invalid() ? "" : null',
    '[attr.data-pending]': 'pending() ? "" : null',
    '[attr.aria-busy]': 'pending() ? "true" : null',
    '[attr.aria-readonly]': 'readonly() ? "true" : null',
    '[attr.aria-required]': 'required() ? "true" : null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null'
  },
  hostDirectives: [
    {
      directive: NgpRadioGroup,
      inputs: [
        'ngpRadioGroupValue:value',
        'ngpRadioGroupDisabled:disabled',
        'ngpRadioGroupOrientation:orientation',
        'ngpRadioGroupCompareWith:compare'
      ],
      outputs: ['ngpRadioGroupValueChange:valueChange']
    },
    {
      directive: RadioGroupReadonlyGuard,
      inputs: ['readonly']
    }
  ]
})
export class RadioGroup<T> {
  /** The validation errors of the bound field, kept in sync by Signal Forms. */
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  /** Whether the control is readonly, kept in sync by Signal Forms. @default false */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Whether the control is hidden, kept in sync by Signal Forms. @default false */
  readonly hidden = input(false, { transform: booleanAttribute });
  /** Whether the bound field is invalid, kept in sync by Signal Forms. @default false */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Whether an async validator is pending, kept in sync by Signal Forms. @default false */
  readonly pending = input(false, { transform: booleanAttribute });
  /** Whether the bound field is touched, kept in sync by Signal Forms. @default false */
  readonly touched = input(false, { transform: booleanAttribute });
  /** Whether the bound field is dirty, kept in sync by Signal Forms. @default false */
  readonly dirty = input(false, { transform: booleanAttribute });
  /** Whether the bound field is required, kept in sync by Signal Forms. @default false */
  readonly required = input(false, { transform: booleanAttribute });
  /** The name of the bound field, kept in sync by Signal Forms. */
  readonly name = input<string>();
  /** Emitted when the focus leaves every radio item, marking the bound field as touched. */
  readonly touch = output<void>();

  protected readonly radioItems = contentChildren<RadioItem, ElementRef<HTMLElement>>(RadioItem, {
    read: ElementRef
  });
  readonly firstRadioItem = computed(() => this.radioItems().at(0));
  readonly #host = injectElementRef<HTMLElement>();
  readonly #radioGroupState = injectRadioGroupState<T>();
  readonly #formFieldState = injectFormFieldState({ optional: true });
  readonly #formField = inject(FORM_FIELD, { self: true, optional: true });
  #errorContainerId: string | null = null;

  protected direction = computed(() =>
    this.#radioGroupState().orientation() === 'horizontal' ? 'row' : 'column'
  );

  readonly #applyHostState = (): void => {
    const invalid = this.invalid();
    const pending = this.pending();
    // Register afterRenderEffect dependencies for field state changes.
    this.touched();
    const state = this.#formFieldState();
    state?.invalid();
    state?.touched();
    state?.pending();
    state?.descriptions();
    // NgpFormControl's own data bindings overwrite these declarative host bindings after render.
    this.#reconcilePrimitiveState(invalid, pending);
    this.#syncErrorDescription();
  };

  constructor() {
    afterRenderEffect(this.#applyHostState);
  }

  focus(options?: FocusOptions): void {
    toNativeElement(this.firstRadioItem)?.focus(options);
  }

  reset(): void {
    if (this.#formField) {
      this.#radioGroupState().setValue(this.#radioGroupState().value(), { emit: false });
      return;
    }
    this.#radioGroupState().setValue(null);
  }

  protected onFocusOut(event: FocusEvent): void {
    const target = event.relatedTarget as HTMLElement | null;
    if (!this.radioItems().some(item => item.nativeElement === target)) {
      this.touch.emit();
    }
  }

  #reconcilePrimitiveState(invalid: boolean, pending: boolean): void {
    const host = this.#host.nativeElement;
    if (invalid) {
      host.setAttribute('data-invalid', '');
      host.setAttribute('aria-invalid', 'true');
    } else {
      host.removeAttribute('data-invalid');
      host.removeAttribute('aria-invalid');
    }
    if (pending) {
      host.setAttribute('data-pending', '');
    } else {
      host.removeAttribute('data-pending');
    }
  }

  // NgpFormControl wires label and description ids; the field error container id is added here.
  #syncErrorDescription(): void {
    const host = this.#host.nativeElement;
    const container = host.closest('drgn-form-item')?.querySelector<HTMLElement>('.errors') ?? null;
    const nextId = container?.id || null;
    if (nextId === null && this.#errorContainerId === null) {
      return;
    }
    const ids = new Set((host.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean));
    let changed = false;
    if (this.#errorContainerId && this.#errorContainerId !== nextId) {
      changed = ids.delete(this.#errorContainerId);
    }
    this.#errorContainerId = nextId;
    if (nextId && !ids.has(nextId)) {
      ids.add(nextId);
      changed = true;
    }
    if (!changed) {
      return;
    }
    if (ids.size > 0) {
      host.setAttribute('aria-describedby', [...ids].join(' '));
    } else {
      host.removeAttribute('aria-describedby');
    }
  }
}
