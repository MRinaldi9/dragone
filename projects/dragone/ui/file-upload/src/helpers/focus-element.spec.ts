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
    <ul #focusManager="focusManager" drgnFocusManager [fallbackElement]="fallback()">
      @for (item of items(); track item) {
        <li [drgnFocusElement]="item">
          <button type="button" (click)="focusManager.focusNext(item)">{{ item }}</button>
        </li>
      }
    </ul>
  `
})
class HostWithButtonItems {
  readonly items = input<string[]>(['first', 'second']);
  readonly fallback = viewChild.required('upload', { read: ElementRef });
}

@Component({
  imports: [FocusManager, FocusElement],
  template: `
    <button #upload type="button">Upload</button>
    <ul #focusManager="focusManager" drgnFocusManager [fallbackElement]="fallback()">
      @for (item of items(); track item) {
        <li [drgnFocusElement]="item">
          <span>{{ item }}</span>
        </li>
      }
    </ul>
    <button type="button" (click)="focusManager.focusNext('first')">Focus first item</button>
  `
})
class HostWithSpanItems {
  readonly items = input<string[]>(['first']);
  readonly fallback = viewChild.required('upload', { read: ElementRef });
}

describe(FocusElement, () => {
  const mountButtonItems = async (
    items: WritableSignal<string[]> = signal(['first', 'second'])
  ) => {
    const { locator } = await render(HostWithButtonItems, { inputs: { items } });

    return { locator, items };
  };

  const mountSpanItems = async () => {
    const { locator } = await render(HostWithSpanItems);

    return { locator };
  };

  it('registers the inner button of every rendered item', async () => {
    const { locator } = await mountButtonItems(signal(['first', 'second', 'third']));

    await locator.getByRole('button', { name: 'second' }).click();

    await expect.element(locator.getByRole('button', { name: 'third' })).toHaveFocus();
  });

  it('unregisters an item when the list drops it', async () => {
    const { locator, items } = await mountButtonItems(signal(['first', 'second', 'third']));

    items.set(['first', 'third']);

    await expect.element(locator.getByRole('button', { name: 'second' })).not.toBeInTheDocument();

    await locator.getByRole('button', { name: 'first' }).click();

    await expect.element(locator.getByRole('button', { name: 'third' })).toHaveFocus();
  });

  it('falls back to the upload button when the item has no inner button', async () => {
    const { locator } = await mountSpanItems();

    await locator.getByRole('button', { name: 'Focus first item' }).click();

    await expect.element(locator.getByRole('button', { name: 'Upload' })).toHaveFocus();
  });
});
