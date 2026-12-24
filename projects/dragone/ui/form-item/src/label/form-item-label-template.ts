import { Directive, inject, TemplateRef } from '@angular/core';

export interface FormItemLabelContext {
  readonly $implicit: string | undefined;
}

/**
 * Marks an `ng-template` inside a `drgn-form-item` as the custom renderer for the label. When
 * present, it replaces the default `label` text and is instantiated once with a
 * {@link FormItemLabelContext}.
 */
@Directive({
  selector: 'ng-template[drgnTemplate="formItemLabel"]'
})
export class FormItemLabelTemplate {
  readonly templateRef = inject<TemplateRef<FormItemLabelContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: FormItemLabelTemplate,
    // oxlint-disable-next-line no-unused-vars
    context: unknown
  ): context is FormItemLabelContext {
    return true;
  }
}
