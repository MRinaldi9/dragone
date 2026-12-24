import { Directive } from '@angular/core';
import { NgpLabel } from 'ng-primitives/form-field';

@Directive({
  selector: '[drgnFormItemLabel]',
  hostDirectives: [{ directive: NgpLabel, inputs: ['id'] }]
})
export class FormItemLabel {}
