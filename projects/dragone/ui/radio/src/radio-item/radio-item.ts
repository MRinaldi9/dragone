import { Component } from '@angular/core';
import { NgpRadioIndicator, NgpRadioItem } from 'ng-primitives/radio';

import { TestId } from '@dragone/ui/utils';

import { injectRadioGroupContext } from '../radio-group-context';

@Component({
  selector: 'drgn-radio-item',
  imports: [NgpRadioIndicator, TestId],
  template: `
    <div ngpRadioIndicator name="radio-button" drgnTestId="radio-indicator">
      <span class="indicator-dot"></span>
    </div>
    <p class="title drgn-label-md-400" drgnTestId="radio-title">
      <ng-content />
    </p>
  `,
  styleUrl: './radio-item.css',
  host: {
    '[attr.readonly]': 'radioGroupReadonly() ? "" : null'
  },
  hostDirectives: [
    {
      directive: NgpRadioItem,
      inputs: ['ngpRadioItemValue:value', 'ngpRadioItemDisabled:disabled']
    }
  ]
})
export class RadioItem {
  protected readonly radioGroupReadonly = injectRadioGroupContext().readonly;
}
