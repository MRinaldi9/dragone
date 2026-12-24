import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  effect,
  ElementRef,
  inject,
  input,
  type TemplateRef,
  viewChild
} from '@angular/core';
import { FORM_FIELD, type ValidationError } from '@angular/forms/signals';
import { injectFormFieldState, NgpFormField } from 'ng-primitives/form-field';
import { uniqueId } from 'ng-primitives/utils';

import { Logger, provideLogger, Status, TestId } from '@dragone/ui/utils';

import { FormItemDescription } from './description/form-item-description';
import {
  FormItemDescriptionTemplate,
  type FormItemDescriptionContext
} from './description/form-item-description-template';
import { FormItemError } from './error/form-item-error';
import { FormItemErrorTemplate, type FormItemErrorContext } from './error/form-item-error-template';
import { FormItemLabel } from './label/form-item-label';
import { FormItemLabelTemplate, type FormItemLabelContext } from './label/form-item-label-template';

export type FormItemErrorVisibility = 'touched' | 'dirty' | 'always';

export type FormItemControlLayout = 'vertical' | 'horizontal';

@Component({
  selector: 'drgn-form-item',
  imports: [FormItemLabel, FormItemDescription, FormItemError, NgTemplateOutlet, TestId],
  templateUrl: './form-item.html',
  styleUrl: './form-item.css',
  ...(ngDevMode ? { providers: [provideLogger(FormItem.name)] } : {}),
  host: {
    '[attr.data-control-layout]': "inline() ? 'horizontal' : 'vertical'",
    '[attr.data-readonly]': 'isReadonly() ? "" : null',
    '[attr.hidden]': 'isHidden() ? "" : null',
    '[attr.aria-busy]': 'isPending() ? "true" : null'
  },
  hostDirectives: [NgpFormField, { directive: Status, inputs: ['drgnStatus'] }]
})
export class FormItem {
  /**
   * The plain-text label rendered above the control. Ignored when a `drgnTemplate="formItemLabel"`
   * template is projected.
   */
  readonly label = input<string>();
  /**
   * The plain-text helper text rendered below the control. Ignored when a
   * `drgnTemplate="formItemDescription"` template is projected.
   */
  readonly description = input<string>();
  /** Renders the label, control and description on a single row. @default false */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Which field state gates the rendering of validation errors. @default 'touched' */
  readonly errorVisibility = input<FormItemErrorVisibility>('touched');
  /** Fixed id for the label element. Falls back to a generated unique id. */
  readonly labelId = input<string | undefined>();
  /** Fixed id for the description element. Falls back to a generated unique id. */
  readonly descriptionId = input<string | undefined>();

  readonly #fallbackLabelId = uniqueId('drgn-form-item-label');
  readonly #fallbackDescriptionId = uniqueId('drgn-form-item-description');
  readonly #fallbackControlId = uniqueId('drgn-form-item-control');
  private readonly formField = contentChild(FORM_FIELD);
  private readonly controlElement = contentChild(FORM_FIELD, { read: ElementRef<HTMLElement> });
  private readonly errorsContainer = viewChild<ElementRef<HTMLElement>>('errorsContainer');
  private readonly formFieldState = injectFormFieldState({ optional: true });
  private readonly logger = ngDevMode ? inject(Logger) : null;
  private managedControlId: string | undefined = undefined;
  #warnedLabelAssociation = false;
  protected readonly labelTemplate = contentChild(FormItemLabelTemplate);
  protected readonly descriptionTemplate = contentChild(FormItemDescriptionTemplate);
  protected readonly errorTemplate = contentChild(FormItemErrorTemplate);
  protected readonly defaultErrorTemplate =
    viewChild.required<TemplateRef<FormItemErrorContext>>('defaultError');
  protected readonly defaultLabelTemplate =
    viewChild.required<TemplateRef<FormItemLabelContext>>('defaultLabel');
  protected readonly defaultDescriptionTemplate =
    viewChild.required<TemplateRef<FormItemDescriptionContext>>('defaultDescription');

  protected readonly errorOutletTemplate = computed(
    () => this.errorTemplate()?.templateRef ?? this.defaultErrorTemplate()
  );
  protected readonly labelOutletTemplate = computed(
    () => this.labelTemplate()?.templateRef ?? this.defaultLabelTemplate()
  );
  protected readonly descriptionOutletTemplate = computed(
    () => this.descriptionTemplate()?.templateRef ?? this.defaultDescriptionTemplate()
  );

  protected readonly labelElementId = computed(() => this.labelId() ?? this.#fallbackLabelId);
  protected readonly descriptionElementId = computed(
    () => this.descriptionId() ?? this.#fallbackDescriptionId
  );
  protected readonly errorsContainerId = uniqueId('drgn-form-item-errors');
  // A projected label template owns its rendered text; the alert falls back to the generic name.
  protected readonly errorsLabel = computed(() => {
    const label = this.label();
    return label ? `${label} errors` : 'Form item errors';
  });
  protected readonly hasLabel = computed(
    () => Boolean(this.label()) || this.labelTemplate() !== undefined
  );
  protected readonly hasDescription = computed(
    () => Boolean(this.description()) || this.descriptionTemplate() !== undefined
  );
  protected readonly isRequired = computed(() => this.formField()?.state().required() ?? false);
  protected readonly isReadonly = computed(() => this.formField()?.state().readonly() ?? false);
  protected readonly isHidden = computed(() => this.formField()?.state().hidden() ?? false);
  protected readonly isPending = computed(() => this.formField()?.state().pending() ?? false);
  protected readonly errors = computed<readonly ValidationError.WithFieldTree[]>(() => {
    const formField = this.formField();
    if (!formField) {
      return [];
    }
    const state = formField.state();
    const visibility = this.errorVisibility();
    const isVisible =
      visibility === 'always' || (visibility === 'dirty' ? state.dirty() : state.touched());
    if (!isVisible || state.pending()) {
      return [];
    }
    return formField.errors();
  });

  constructor() {
    // The compiler strips the `animate.leave` attribute from the DOM, so mirror it back for the
    // leave animation selector and attribute-based consumers.
    afterRenderEffect({
      write: () => {
        const container = this.errorsContainer()?.nativeElement;
        if (container) {
          container.setAttribute('animate.leave', 'error-leave');
        }
      }
    });
    this.#wireControlAria();
    if (ngDevMode) {
      effect(() => {
        if (!this.formField()) {
          this.logger?.warn(
            'A drgn-form-item expects a projected control with a [formField] binding.'
          );
        }
      });
    }
  }

  #wireControlAria(): void {
    // Mirrors control id, aria-labelledby, aria-invalid, aria-required and aria-describedby.
    afterRenderEffect({
      write: () => {
        const state = this.formFieldState();
        const element = this.controlElement()?.nativeElement;
        if (!state || !element) {
          return;
        }
        const registeredControlId = state.formControl();
        if (registeredControlId !== null && registeredControlId !== this.managedControlId) {
          return;
        }
        // Plain Signal Forms controls do not carry ngpFormControl, so mirror its aria wiring
        // through the form field state.
        const controlId = element.id || (this.managedControlId ?? this.#fallbackControlId);
        this.managedControlId = controlId;
        if (!element.id) {
          element.id = controlId;
        }
        if (registeredControlId !== controlId) {
          state.setFormControl(controlId);
        }
        this.#syncLabelAssociation(element);
        const hasErrors = this.errors().length > 0;
        const invalid = state.invalid() === true;
        const touched = state.touched() === true;
        this.#syncValidationAria(element, invalid, touched, hasErrors);
        this.#syncRequiredAria(element);
        this.#syncDescribedBy(element, hasErrors);
      }
    });
  }

  #syncLabelAssociation(element: HTMLElement): void {
    const labelId = this.labelElementId();
    const labelledBy = element.getAttribute('aria-labelledby');
    if (!this.hasLabel()) {
      return;
    }
    if (labelledBy === null) {
      element.setAttribute('aria-labelledby', labelId);
      return;
    }
    if (ngDevMode && !labelledBy.split(/\s+/).includes(labelId) && !this.#warnedLabelAssociation) {
      this.#warnedLabelAssociation = true;
      this.logger?.warn(
        'A drgn-form-item label is not linked to the control: the control defines aria-labelledby.'
      );
    }
  }

  #syncValidationAria(
    element: HTMLElement,
    invalidField: boolean,
    touched: boolean,
    hasErrors: boolean
  ): void {
    if (invalidField && (hasErrors || touched)) {
      element.setAttribute('aria-invalid', 'true');
    } else {
      element.removeAttribute('aria-invalid');
    }
  }

  #syncRequiredAria(element: HTMLElement): void {
    if (this.isRequired()) {
      element.setAttribute('aria-required', 'true');
    } else {
      element.removeAttribute('aria-required');
    }
  }

  #syncDescribedBy(element: HTMLElement, hasErrors: boolean): void {
    const describedBy = [
      this.hasDescription() ? this.descriptionElementId() : null,
      hasErrors ? this.errorsContainerId : null
    ].filter((id): id is string => id !== null);
    if (describedBy.length > 0) {
      element.setAttribute('aria-describedby', describedBy.join(' '));
    } else {
      element.removeAttribute('aria-describedby');
    }
  }
}
