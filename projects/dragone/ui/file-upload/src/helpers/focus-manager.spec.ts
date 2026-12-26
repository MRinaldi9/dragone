import {
  Component,
  input,
  ElementRef,
  type WritableSignal,
  signal,
  viewChild
} from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { FocusElement } from './focus-element';
import { FocusManager } from './focus-manager';

@Component({
  imports: [FocusManager, FocusElement],
  template: `
    <button #upload type="button">Upload</button>
    <button type="button" (click)="focusManager.focusNext('missing')">Focus missing key</button>
    <ul #focusManager="focusManager" drgnFocusManager [fallbackElement]="fallback()">
      @for (item of items(); track item) {
        <li [drgnFocusElement]="item">
          <button
            type="button"
            [disabled]="disabledItem() === item"
            (click)="focusManager.focusNext(item)"
          >
            {{ item }}
          </button>
        </li>
      }
    </ul>
  `
})
class HostWithFocusItems {
  readonly items = input<string[]>(['first', 'second']);
  readonly disabledItem = input<string | null>(null);
  readonly fallback = viewChild.required('upload', { read: ElementRef });
}

describe(FocusManager, () => {
  const mountFocusHost = async (
    options: {
      items?: WritableSignal<string[]>;
      disabledItem?: WritableSignal<string | null>;
    } = {}
  ) => {
    const items = options.items ?? signal(['first', 'second']);
    const disabledItem = options.disabledItem ?? signal<string | null>(null);
    const { locator } = await render(HostWithFocusItems, { inputs: { items, disabledItem } });

    return { locator };
  };

  it('focuses the next registered button', async () => {
    const { locator } = await mountFocusHost();

    await locator.getByRole('button', { name: 'first' }).click();

    await expect.element(locator.getByRole('button', { name: 'second' })).toHaveFocus();
  });

  it('wraps to the previous button from the last item', async () => {
    const { locator } = await mountFocusHost();

    await locator.getByRole('button', { name: 'second' }).click();

    await expect.element(locator.getByRole('button', { name: 'first' })).toHaveFocus();
  });

  it('falls back to the fallback element when the next button is disabled', async () => {
    const { locator } = await mountFocusHost({ disabledItem: signal('second') });

    await locator.getByRole('button', { name: 'first' }).click();

    await expect.element(locator.getByRole('button', { name: 'Upload' })).toHaveFocus();
  });

  it('falls back to the fallback element when the key is not tracked', async () => {
    const { locator } = await mountFocusHost({ items: signal([]) });

    await locator.getByRole('button', { name: 'Focus missing key' }).click();

    await expect.element(locator.getByRole('button', { name: 'Upload' })).toHaveFocus();
  });
});
