import { Directive, inject, TemplateRef } from '@angular/core';

export interface FormItemDescriptionContext {
  readonly $implicit: string | undefined;
}

/**
 * Marks an `ng-template` inside a `drgn-form-item` as the custom renderer for the description. When
 * present, it replaces the default `description` text and is instantiated once with a
 * {@link FormItemDescriptionContext}.
 */
@Directive({
  selector: 'ng-template[drgnTemplate="formItemDescription"]'
})
export class FormItemDescriptionTemplate {
  readonly templateRef = inject<TemplateRef<FormItemDescriptionContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: FormItemDescriptionTemplate,
    // oxlint-disable-next-line no-unused-vars
    context: unknown
  ): context is FormItemDescriptionContext {
    return true;
  }
}
