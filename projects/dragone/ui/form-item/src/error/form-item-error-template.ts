import { Directive, inject, TemplateRef } from '@angular/core';
import type { ValidationError } from '@angular/forms/signals';

export interface FormItemErrorContext {
  readonly $implicit: ValidationError.WithFieldTree;
}

/**
 * Marks an `ng-template` inside a `drgn-form-item` as the custom renderer for validation errors.
 * When present, it replaces the default error message for every rendered error; the template is
 * instantiated once per error with a {@link FormItemErrorContext}.
 */
@Directive({
  selector: 'ng-template[drgnTemplate="formItemError"]'
})
export class FormItemErrorTemplate {
  readonly templateRef = inject<TemplateRef<FormItemErrorContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: FormItemErrorTemplate,
    // oxlint-disable-next-line no-unused-vars
    context: unknown
  ): context is FormItemErrorContext {
    return true;
  }
}
