import { Component, input, output, signal } from '@angular/core';
import { disabled, form, FormField, hidden, max, min, readonly } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';
import { cdp, userEvent, type Locator } from 'vitest/browser';

import { FormItem } from '@dragone/ui/form-item';

import { Slider } from './slider';

const pointerDownCenter = (element: Element): void => {
  const rect = element.getBoundingClientRect();
  element.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      isPrimary: true,
      button: 0,
      buttons: 1,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2
    })
  );
};

const dispatchKeydown = (element: Element, key: string): void => {
  element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
};

const dispatchPointerDownCenter = (element: Element): PointerEvent => {
  const rect = element.getBoundingClientRect();
  const event = new PointerEvent('pointerdown', {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    isPrimary: true,
    button: 0,
    buttons: 1,
    clientX: rect.left + rect.width / 2,
    clientY: rect.top + rect.height / 2
  });
  element.dispatchEvent(event);
  return event;
};

const watchEvent = (
  element: Element,
  type: string
): ReturnType<typeof vi.fn<(event: Event) => void>> => {
  const handler = vi.fn<(event: Event) => void>();
  element.addEventListener(type, handler);
  return handler;
};

const keydownPrevented = (element: Element, key: string): boolean => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  return event.defaultPrevented;
};

const contractElement = (root: Element, selector: string): HTMLElement => {
  const element = root.querySelector<HTMLElement>(selector);
  expect(element, `expected the contract element "${selector}" to be rendered`).not.toBeNull();
  return element as HTMLElement;
};

const measureRangeRatio = (track: Locator, range: Locator): number => {
  const trackRect = track.element().getBoundingClientRect();
  expect(trackRect.width).toBeGreaterThan(0);
  return range.element().getBoundingClientRect().width / trackRect.width;
};

@Component({
  imports: [Slider],
  template: `
    <drgn-slider (touch)="touch.emit()" />
    <button data-testid="outside">Fuori</button>
  `
})
class SliderTouchHost {
  readonly touch = output<void>();
}

@Component({
  imports: [FormItem, FormField, Slider],
  template: `
    <drgn-form-item label="Volume" description="Scegli un valore">
      <drgn-slider data-testid="slider" [formField]="form.volume" />
    </drgn-form-item>
    <span data-testid="form-value">{{ form.volume().value() }}</span>
    <span data-testid="form-touched">{{ form.volume().touched() }}</span>
    <button data-testid="set-form-value" (click)="form.volume().value.set(30)">30</button>
    <button data-testid="outside">Fuori</button>
  `
})
class FieldFormHost {
  readonly isDisabled = input(false);
  readonly isReadonly = input(false);
  readonly isHidden = input(false);
  readonly min = input(0);
  readonly max = input(100);
  readonly form = form(signal({ volume: 0 }), path => {
    min(path.volume, () => this.min());
    max(path.volume, () => this.max());
    disabled(path.volume, { when: () => this.isDisabled() });
    readonly(path.volume, { when: () => this.isReadonly() });
    hidden(path.volume, { when: () => this.isHidden() });
  });
}

@Component({
  imports: [Slider],
  template: `<drgn-slider data-testid="guarded-slider" [readonly]="isReadonly()" [value]="20" />`
})
class ReadonlyBindingHost {
  readonly isReadonly = input(false);
}

async function mountFieldFormHost() {
  const isDisabled = signal(false);
  const isReadonly = signal(false);
  const isHidden = signal(false);
  const min = signal(0);
  const max = signal(100);

  const { locator } = await render(FieldFormHost, {
    inputs: { isDisabled, isReadonly, isHidden, min, max }
  });

  return { locator, isDisabled, isReadonly, isHidden, min, max };
}

const resolvedTokenColor = (scope: Element, token: string): string => {
  const probe = document.createElement('span');
  probe.style.setProperty('color', `var(${token})`);
  scope.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
};

const resolvedTokenTransition = (scope: Element): { duration: string; timing: string } => {
  const probe = document.createElement('span');
  probe.style.setProperty(
    'transition',
    'transform var(--drgn-motion-duration-short) var(--drgn-motion-easing-standard)'
  );
  scope.append(probe);
  const style = getComputedStyle(probe);
  const resolved = {
    duration: style.transitionDuration,
    timing: style.transitionTimingFunction
  };
  probe.remove();
  return resolved;
};

const expectSortIcon = (steppers: Element, selector: string, iconName: string): void => {
  const icon = contractElement(steppers, selector);
  expect(icon.classList.contains('slider-sort-icon')).toBeTruthy();
  expect(icon.getAttribute('name')).toBe(iconName);
  expect(icon.getAttribute('size')).toBe('16px');
  expect(icon.getAttribute('aria-hidden')).toBe('true');

  const svg = icon.querySelector('svg');
  expect(svg).not.toBeNull();
  expect(svg?.getAttribute('viewBox')).toBe('0 0 384 512');
};

const expectIconOverlay = (
  steppers: Element,
  selector: string,
  color: string,
  transition: { duration: string; timing: string }
): void => {
  const style = getComputedStyle(contractElement(steppers, selector));

  expect(style.position).toBe('absolute');
  expect(style.top).toBe('0px');
  expect(style.right).toBe('0px');
  expect(style.bottom).toBe('0px');
  expect(style.left).toBe('0px');
  expect(style.pointerEvents).toBe('none');
  expect(style.color).toBe(color);
  expect(style.transitionProperty).toBe('transform');
  expect(style.transitionDuration).toBe(transition.duration);
  expect(style.transitionTimingFunction).toBe(transition.timing);
};

const expectCompositeGlyph = (steppers: Element, selector: string, box: DOMRect): void => {
  const icon = contractElement(steppers, selector);
  expect(getComputedStyle(icon).transform).toBe('none');

  const rect = icon.getBoundingClientRect();
  expect(rect.left).toBeCloseTo(box.left, 1);
  expect(rect.top).toBeCloseTo(box.top, 1);
  expect(rect.width).toBeCloseTo(box.width, 1);
  expect(rect.height).toBeCloseTo(box.height, 1);
};

describe(Slider, () => {
  describe('default render', () => {
    it('renders the track, the range and the thumb with the contract defaults', async () => {
      const { locator } = await render(Slider);

      await expect.element(locator.getByTestId('slider-track')).toBeInTheDocument();
      await expect.element(locator.getByTestId('slider-range')).toBeInTheDocument();

      const thumb = locator.getByRole('slider');
      await expect.element(thumb).toHaveAttribute('aria-valuemin', '0');
      await expect.element(thumb).toHaveAttribute('aria-valuemax', '100');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '0');
      await expect.element(thumb).toHaveAttribute('tabindex', '0');
      await expect.element(thumb).not.toHaveAttribute('aria-disabled');
      await expect.element(thumb).not.toHaveAttribute('aria-required');
    });

    it('renders the min and max labels, the spinbutton and the stepper triggers', async () => {
      const { locator } = await render(Slider);

      await expect.element(locator.getByTestId('slider-min-label')).toHaveTextContent('0');
      await expect.element(locator.getByTestId('slider-max-label')).toHaveTextContent('100');
      const spin = locator.getByRole('spinbutton');
      await expect.element(spin).toHaveValue('0');
      await expect.element(spin).not.toHaveAttribute('aria-required');
      await expect.element(locator.getByTestId('slider-step-up')).toBeInTheDocument();
      await expect.element(locator.getByTestId('slider-step-down')).toBeInTheDocument();
    });
  });

  describe('value / min / max / step synchronization', () => {
    it('applies value, min, max and step to the thumb, the labels, the range and the spinbutton', async () => {
      const min = signal(0);
      const max = signal(100);
      const step = signal(1);
      const value = signal(0);
      const { locator } = await render(Slider, { inputs: { min, max, step, value } });

      min.set(10);
      max.set(90);
      step.set(5);
      value.set(30);

      const thumb = locator.getByRole('slider');
      await expect.element(thumb).toHaveAttribute('aria-valuemin', '10');
      await expect.element(thumb).toHaveAttribute('aria-valuemax', '90');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '30');
      await expect.element(locator.getByTestId('slider-min-label')).toHaveTextContent('10');
      await expect.element(locator.getByTestId('slider-max-label')).toHaveTextContent('90');

      const spin = locator.getByRole('spinbutton');
      await expect.element(spin).toHaveValue('30');
      await expect.element(spin).toHaveAttribute('min', '10');
      await expect.element(spin).toHaveAttribute('max', '90');
      await expect.element(spin).toHaveAttribute('step', '5');
    });

    it('grows the range proportionally to the value within the current bounds', async () => {
      expect.hasAssertions();
      const min = signal(0);
      const max = signal(100);
      const value = signal(0);
      const { locator } = await render(Slider, { inputs: { min, max, value } });

      min.set(10);
      max.set(90);
      value.set(30);
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '30');

      const track = locator.getByTestId('slider-track');
      const range = locator.getByTestId('slider-range');
      const lower = measureRangeRatio(track, range);
      expect(lower).toBeGreaterThan(0.15);
      expect(lower).toBeLessThan(0.35);

      value.set(70);
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '70');

      const upper = measureRangeRatio(track, range);
      expect(upper).toBeGreaterThan(0.6);
      expect(upper).toBeLessThan(0.9);
      expect(upper).toBeGreaterThan(lower + 0.3);
    });

    it('pushes external value sets into the state without echoing valueChange', async () => {
      const valueChange = vi.fn<(value: number) => void>();
      const value = signal(0);
      const { locator } = await render(Slider, { inputs: { value }, outputs: { valueChange } });

      value.set(50);

      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '50');
      expect(valueChange).not.toHaveBeenCalled();
    });

    it('propagates slider interactions back into the value model through valueChange', async () => {
      const valueChange = vi.fn<(value: number) => void>();
      const { locator } = await render(Slider, { outputs: { valueChange } });

      await locator.getByTestId('slider-step-up').click();

      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '1');
      expect(valueChange).toHaveBeenCalledWith(1);
    });
  });

  describe('thumb keyboard navigation', () => {
    it('moves the value with the arrow keys by one step in each direction', async () => {
      const valueChange = vi.fn<(value: number) => void>();
      const { locator } = await render(Slider, { outputs: { valueChange } });
      const thumb = locator.getByRole('slider');
      const spin = locator.getByRole('spinbutton');

      thumb.element().focus();
      await expect.element(thumb).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '1');
      await expect.element(spin).toHaveValue('1');

      await userEvent.keyboard('{ArrowUp}');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '2');
      await expect.element(spin).toHaveValue('2');

      await userEvent.keyboard('{ArrowLeft}');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '1');
      await expect.element(spin).toHaveValue('1');

      await userEvent.keyboard('{ArrowDown}');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '0');
      await expect.element(spin).toHaveValue('0');

      expect(valueChange).toHaveBeenCalledWith(1);
    });

    it('honours a custom step, moves ten steps with Shift+Arrow and jumps with Home and End', async () => {
      const valueChange = vi.fn<(value: number) => void>();
      const step = signal(1);
      const { locator } = await render(Slider, { inputs: { step }, outputs: { valueChange } });
      const thumb = locator.getByRole('slider');
      const spin = locator.getByRole('spinbutton');

      step.set(5);
      await expect.element(spin).toHaveAttribute('step', '5');
      thumb.element().focus();
      await expect.element(thumb).toHaveFocus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '5');
      await expect.element(spin).toHaveValue('5');

      await userEvent.keyboard('{ArrowDown}');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '0');

      await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '50');
      await expect.element(spin).toHaveValue('50');

      await userEvent.keyboard('{End}');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '100');
      await expect.element(spin).toHaveValue('100');

      await userEvent.keyboard('{Home}');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '0');
      await expect.element(spin).toHaveValue('0');

      expect(valueChange).toHaveBeenCalledWith(50);
      expect(valueChange).toHaveBeenLastCalledWith(0);
    });
  });

  describe('track pointerdown', () => {
    it('sets the proportional value, syncs the spinbutton and focuses the thumb', async () => {
      const { locator } = await render(Slider);
      const thumb = locator.getByRole('slider');
      const track = locator.getByTestId('slider-track');
      expect(track.element().getBoundingClientRect().width).toBeGreaterThan(0);

      await track.click();

      await expect.element(thumb).toHaveAttribute('aria-valuenow', '50');
      await expect.element(locator.getByRole('spinbutton')).toHaveValue('50');
      await expect.element(thumb).toHaveFocus();
    });
  });

  describe('lateral spinbutton input', () => {
    it('updates the value while typing an in-range number', async () => {
      const { locator } = await render(Slider);
      const spin = locator.getByRole('spinbutton');

      await spin.fill('42');

      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '42');
    });

    it('clamps an out-of-range value and normalizes the display when committed', async () => {
      const { locator } = await render(Slider);
      const spin = locator.getByRole('spinbutton');

      await spin.fill('500');
      await expect.element(locator.getByRole('slider')).not.toHaveAttribute('aria-valuenow', '500');

      await userEvent.keyboard('{Enter}');

      await expect.element(spin).toHaveValue('100');
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '100');
    });

    it('snaps an unstepped value to the step when committed', async () => {
      const { locator } = await render(Slider, { inputs: { step: 5 } });
      const thumb = locator.getByRole('slider');
      const spin = locator.getByRole('spinbutton');

      await spin.fill('7');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '7');

      await userEvent.keyboard('{Enter}');
      await expect.element(spin).not.toHaveValue('7');

      const display = (spin.element() as HTMLInputElement).value;
      expect(Number(display) % 5).toBe(0);
      await expect.element(thumb).toHaveAttribute('aria-valuenow', display);
    });

    it('restores the current slider value when the input is emptied and committed', async () => {
      const { locator } = await render(Slider, { inputs: { value: 50 } });
      const thumb = locator.getByRole('slider');
      const spin = locator.getByRole('spinbutton');
      await expect.element(spin).toHaveValue('50');

      await spin.fill('');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '50');

      await userEvent.keyboard('{Tab}');

      await expect.element(spin).toHaveValue('50');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '50');
    });
  });

  describe('stepper icon triggers', () => {
    it('exposes both steppers as buttons with accessible names', async () => {
      const { locator } = await render(Slider);

      const stepUp = locator.getByRole('button', { name: 'Aumenta' });
      const stepDown = locator.getByRole('button', { name: 'Riduci' });
      await expect.element(stepUp).toBeInTheDocument();
      await expect.element(stepDown).toBeInTheDocument();

      await stepUp.click();
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '1');
      await stepDown.click();
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '0');
    });

    it('increments and decrements the value by step', async () => {
      const { locator } = await render(Slider, { inputs: { step: 5 } });
      const thumb = locator.getByRole('slider');
      const spin = locator.getByRole('spinbutton');

      await locator.getByTestId('slider-step-up').click();
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '5');
      await expect.element(spin).toHaveValue('5');

      await locator.getByTestId('slider-step-down').click();
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '0');
      await expect.element(spin).toHaveValue('0');
    });

    it('keeps the value at max when incrementing beyond it', async () => {
      const { locator } = await render(Slider, { inputs: { value: 100 } });
      const thumb = locator.getByRole('slider');

      await locator.getByTestId('slider-step-up').click();

      await expect.element(thumb).toHaveAttribute('aria-valuenow', '100');
    });

    it('keeps the value at min when decrementing below it', async () => {
      const { locator } = await render(Slider);
      const thumb = locator.getByRole('slider');

      await locator.getByTestId('slider-step-down').click();

      await expect.element(thumb).toHaveAttribute('aria-valuenow', '0');
    });

    it('keeps the spinbutton focused when a stepper is pressed', async () => {
      const { locator } = await render(Slider);
      const spin = locator.getByRole('spinbutton');

      await spin.click();
      await expect.element(spin).toHaveFocus();

      await locator.getByTestId('slider-step-up').click();

      await expect.element(spin).toHaveFocus();
      await expect.element(spin).toHaveValue('1');
    });
  });

  describe('disabled state', () => {
    it('marks the host and the thumb disabled and disables the spinbutton', async () => {
      const { locator } = await render(Slider, { inputs: { disabled: true } });

      await expect.element(locator).toHaveAttribute('data-disabled');

      const thumb = locator.getByRole('slider');
      await expect.element(thumb).toHaveAttribute('data-disabled');
      await expect.element(thumb).toHaveAttribute('aria-disabled', 'true');
      await expect.element(thumb).toHaveAttribute('tabindex', '-1');
      await expect.element(locator.getByRole('spinbutton')).toBeDisabled();
    });

    it('ignores keyboard, pointer and stepper interactions when disabled', async () => {
      const { locator } = await render(Slider, {
        inputs: { disabled: true, value: 20 }
      });
      const thumb = locator.getByRole('slider');
      const spin = locator.getByRole('spinbutton');
      const track = locator.getByTestId('slider-track');

      dispatchKeydown(thumb.element(), 'ArrowRight');
      pointerDownCenter(track.element());
      await expect.element(locator.getByTestId('slider-step-up')).toBeDisabled();

      await expect.element(thumb).toHaveAttribute('aria-valuenow', '20');
      await expect.element(spin).toHaveValue('20');
    });

    it('disables the slider through Signal Forms', async () => {
      const { locator, isDisabled } = await mountFieldFormHost();
      const sliderHost = locator.getByTestId('slider');
      const thumb = locator.getByRole('slider');

      isDisabled.set(true);

      await expect.element(sliderHost).toHaveAttribute('data-disabled');
      await expect.element(thumb).toHaveAttribute('data-disabled');
      await expect.element(thumb).toHaveAttribute('tabindex', '-1');
      await expect.element(locator.getByRole('spinbutton')).toBeDisabled();
    });
  });

  describe('readonly state', () => {
    it('marks the host and the thumb read-only and makes the spinbutton read-only', async () => {
      const { locator } = await render(Slider, { inputs: { readonly: true } });

      await expect.element(locator).toHaveAttribute('data-readonly');

      const thumb = locator.getByRole('slider');
      await expect.element(thumb).toHaveAttribute('aria-readonly', 'true');
      await expect.element(thumb).toHaveAttribute('tabindex', '0');
      await expect.element(locator.getByRole('spinbutton')).toHaveAttribute('readonly');
    });

    it('ignores keyboard, pointer and stepper interactions when readonly', async () => {
      const { locator } = await render(Slider, {
        inputs: { readonly: true, value: 20 }
      });
      const thumb = locator.getByRole('slider');
      const spin = locator.getByRole('spinbutton');
      const track = locator.getByTestId('slider-track');

      thumb.element().focus();
      await expect.element(thumb).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}');

      pointerDownCenter(track.element());
      await locator.getByTestId('slider-step-up').click();

      await expect.element(thumb).toHaveAttribute('aria-valuenow', '20');
      await expect.element(spin).toHaveValue('20');
    });

    it('marks the slider read-only through Signal Forms', async () => {
      const { locator, isReadonly } = await mountFieldFormHost();
      const sliderHost = locator.getByTestId('slider');
      const thumb = locator.getByRole('slider');

      isReadonly.set(true);

      await expect.element(sliderHost).toHaveAttribute('data-readonly');
      await expect.element(thumb).toHaveAttribute('aria-readonly', 'true');
      await expect.element(locator.getByRole('spinbutton')).toHaveAttribute('readonly');
    });
  });

  describe('host bindings', () => {
    it('marks the host tabindex="-1" and delegates focus to the thumb', async () => {
      const { locator } = await render(Slider);

      await expect.element(locator).toHaveAttribute('tabindex', '-1');
      await expect.element(locator.getByRole('slider')).toHaveAttribute('tabindex', '0');
    });

    it('reflects the name input on the host and the spinbutton and omits it when empty', async () => {
      const name = signal('');
      const { locator } = await render(Slider, { inputs: { name } });
      const spin = locator.getByRole('spinbutton');

      await expect.element(locator).not.toHaveAttribute('name');
      await expect.element(spin).not.toHaveAttribute('name');

      name.set('volume');

      await expect.element(locator).toHaveAttribute('name', 'volume');
      await expect.element(spin).toHaveAttribute('name', 'volume');
    });

    it('hides the host when the hidden input is set', async () => {
      const isHidden = signal(false);
      const { locator } = await render(Slider, { inputs: { hidden: isHidden } });

      await expect.element(locator).not.toHaveAttribute('hidden');

      isHidden.set(true);

      await expect.element(locator).toHaveAttribute('hidden');
    });
  });

  describe('focus & touch lifecycle', () => {
    it('focuses the thumb through focus()', async () => {
      const { locator, componentClassInstance } = await render(Slider);

      componentClassInstance.focus();

      await expect.element(locator.getByRole('slider')).toHaveFocus();
    });

    it('delegates the host focus to the thumb', async () => {
      const { locator } = await render(Slider);

      locator.element().focus();

      await expect.element(locator.getByRole('slider')).toHaveFocus();
    });

    it('emits touch only when the focus leaves the slider', async () => {
      const touch = vi.fn<() => void>();
      const { locator } = await render(SliderTouchHost, { outputs: { touch } });
      const thumb = locator.getByRole('slider');

      thumb.element().focus();
      await expect.element(thumb).toHaveFocus();

      await locator.getByRole('spinbutton').click();
      expect(touch).not.toHaveBeenCalled();

      await locator.getByTestId('outside').click();
      expect(touch).toHaveBeenCalledOnce();
    });
  });

  describe('<drgn-form-item> & Signal Forms integration', () => {
    it('associates the thumb and the spinbutton with the field label and description', async () => {
      const { locator } = await mountFieldFormHost();

      const thumb = locator.getByRole('slider', { name: /Volume/ });
      const spin = locator.getByRole('spinbutton', { name: /Volume/ });
      await expect.element(thumb).toBeInTheDocument();
      await expect.element(spin).toBeInTheDocument();

      const thumbLabelledBy =
        (thumb.element() as HTMLElement).getAttribute('aria-labelledby') ?? '';
      expect(thumbLabelledBy).not.toBe('');
      const spinLabelledBy = (spin.element() as HTMLElement).getAttribute('aria-labelledby') ?? '';
      expect(spinLabelledBy).not.toBe('');

      const description = locator.getByText('Scegli un valore');
      const descriptionId = (description.element() as HTMLElement).id;
      const thumbDescribedBy =
        (thumb.element() as HTMLElement).getAttribute('aria-describedby') ?? '';
      expect(thumbDescribedBy.split(' ')).toContain(descriptionId);
      const spinDescribedBy =
        (spin.element() as HTMLElement).getAttribute('aria-describedby') ?? '';
      expect(spinDescribedBy.split(' ')).toContain(descriptionId);
    });

    it('uses the ariaLabelledBy input as aria-labelledby for both controls', async () => {
      const { locator } = await render(Slider, {
        inputs: { ariaLabelledBy: 'custom-slider-label' }
      });

      await expect
        .element(locator.getByRole('slider'))
        .toHaveAttribute('aria-labelledby', 'custom-slider-label');
      await expect
        .element(locator.getByRole('spinbutton'))
        .toHaveAttribute('aria-labelledby', 'custom-slider-label');
    });

    it('falls back to the default ariaLabel on the thumb', async () => {
      const { locator } = await render(Slider);

      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-label', 'Valore');
    });

    it('falls back to ariaLabel and inputAriaLabel as accessible names', async () => {
      const { locator } = await render(Slider, {
        inputs: { ariaLabel: 'Valore custom', inputAriaLabel: 'Importo' }
      });

      await expect
        .element(locator.getByRole('slider'))
        .toHaveAttribute('aria-label', 'Valore custom');
      await expect
        .element(locator.getByRole('spinbutton'))
        .toHaveAttribute('aria-label', 'Importo');
    });

    it('marks both controls aria-invalid only when the slider is invalid and touched', async () => {
      const invalid = signal(false);
      const touched = signal(false);
      const { locator } = await render(Slider, { inputs: { invalid, touched } });
      const thumb = locator.getByRole('slider');
      const spin = locator.getByRole('spinbutton');

      touched.set(true);
      await expect.element(thumb).not.toHaveAttribute('aria-invalid', 'true');
      await expect.element(spin).not.toHaveAttribute('aria-invalid', 'true');

      invalid.set(true);
      await expect.element(locator).toHaveAttribute('data-invalid');
      await expect.element(thumb).toHaveAttribute('aria-invalid', 'true');
      await expect.element(spin).toHaveAttribute('aria-invalid', 'true');
    });

    it('sets aria-required on the spinbutton when required and never on the thumb', async () => {
      const { locator } = await render(Slider, { inputs: { required: true } });

      await expect
        .element(locator.getByRole('spinbutton'))
        .toHaveAttribute('aria-required', 'true');
      await expect.element(locator.getByRole('slider')).not.toHaveAttribute('aria-required');
    });

    it('syncs the value with Signal Forms both ways', async () => {
      const { locator } = await mountFieldFormHost();
      const formValue = locator.getByTestId('form-value');
      await expect.element(formValue).toHaveTextContent('0');

      await locator.getByTestId('set-form-value').click();

      await expect.element(formValue).toHaveTextContent('30');
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '30');
      await expect.element(locator.getByRole('spinbutton')).toHaveValue('30');

      await locator.getByTestId('slider-step-up').click();

      await expect.element(formValue).toHaveTextContent('31');
    });

    it('applies min and max to the field-bound slider', async () => {
      const { locator, min, max } = await mountFieldFormHost();

      min.set(10);
      max.set(90);

      const thumb = locator.getByRole('slider');
      await expect.element(thumb).toHaveAttribute('aria-valuemin', '10');
      await expect.element(thumb).toHaveAttribute('aria-valuemax', '90');
      await expect.element(locator.getByTestId('slider-min-label')).toHaveTextContent('10');
      await expect.element(locator.getByTestId('slider-max-label')).toHaveTextContent('90');

      const spin = locator.getByRole('spinbutton');
      await expect.element(spin).toHaveAttribute('aria-valuemin', '10');
      await expect.element(spin).toHaveAttribute('aria-valuemax', '90');
      await expect.element(spin).toHaveAttribute('min', '10');
      await expect.element(spin).toHaveAttribute('max', '90');
    });

    it('hides the slider through Signal Forms', async () => {
      const { locator, isHidden } = await mountFieldFormHost();
      const sliderHost = locator.getByTestId('slider');

      await expect.element(sliderHost).not.toHaveAttribute('hidden');

      isHidden.set(true);

      await expect.element(sliderHost).toHaveAttribute('hidden');
    });

    it('marks the field touched when the focus leaves the slider', async () => {
      const { locator } = await mountFieldFormHost();
      const touched = locator.getByTestId('form-touched');
      await expect.element(touched).toHaveTextContent('false');

      const thumb = locator.getByRole('slider');
      thumb.element().focus();
      await expect.element(thumb).toHaveFocus();

      await locator.getByTestId('outside').click();

      await expect.element(touched).toHaveTextContent('true');
    });
  });

  describe('seam 1 — overlaid split sort icons', () => {
    it('sizes the .slider-steppers box as a relative 16x16px container with flex 0 0 16px', async () => {
      const { locator } = await render(Slider);
      const style = getComputedStyle(contractElement(locator.element(), '.slider-steppers'));

      expect(style.position).toBe('relative');
      expect(style.inlineSize).toBe('16px');
      expect(style.blockSize).toBe('16px');
      expect(style.flexGrow).toBe('0');
      expect(style.flexShrink).toBe('0');
      expect(style.flexBasis).toBe('16px');
    });

    it('renders exactly the two overlaid sort icons with the contract markup', async () => {
      const { locator } = await render(Slider);
      const steppers = contractElement(locator.element(), '.slider-steppers');

      expect(steppers.querySelectorAll('ng-icon')).toHaveLength(2);

      expectSortIcon(steppers, '.slider-sort-icon-up', 'faSolidSortUp');
      expectSortIcon(steppers, '.slider-sort-icon-down', 'faSolidSortDown');
    });

    it('absolutely insets both icons with the token color, no pointer events and the token transition', async () => {
      const { locator } = await render(Slider);
      const steppers = contractElement(locator.element(), '.slider-steppers');
      const color = resolvedTokenColor(steppers, '--drgn-slider-input-icon-default');
      const transition = resolvedTokenTransition(steppers);

      expect(steppers.querySelectorAll('ng-icon')).toHaveLength(2);
      expectIconOverlay(steppers, '.slider-sort-icon-up', color, transition);
      expectIconOverlay(steppers, '.slider-sort-icon-down', color, transition);
    });

    it('overlays both icons into the exact 16x16px composite glyph at rest', async () => {
      const { locator } = await render(Slider);
      const steppers = contractElement(locator.element(), '.slider-steppers');
      const box = steppers.getBoundingClientRect();

      expect(box.width).toBe(16);
      expect(box.height).toBe(16);

      expectCompositeGlyph(steppers, '.slider-sort-icon-up', box);
      expectCompositeGlyph(steppers, '.slider-sort-icon-down', box);
    });
  });

  describe('seam 2 — independent per-button press nudge', () => {
    const pressStepper = async (stepper: Locator): Promise<void> => {
      await userEvent.pointer({ keys: '[MouseLeft>]', target: stepper.element() });
    };

    const releaseStepper = async (stepper: Locator): Promise<void> => {
      await userEvent.pointer({ keys: '[MouseLeft]', target: stepper.element() });
    };

    const expectPressPointOnStepper = (stepper: Locator): void => {
      const element = stepper.element();
      element.scrollIntoView({ block: 'center', inline: 'center' });
      const rect = element.getBoundingClientRect();
      expect(
        document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
      ).toBe(element);
    };

    // A natively disabled stepper never fires pointer events, so the held-pointer release never
    // settles; the suite also runs inside an iframe, which CDP input addresses in top-frame pixels.
    const pressStepperThroughCdp = async (stepper: Locator): Promise<() => Promise<void>> => {
      const element = stepper.element();
      element.scrollIntoView({ block: 'center', inline: 'center' });
      const rect = element.getBoundingClientRect();
      const localX = rect.left + rect.width / 2;
      const localY = rect.top + rect.height / 2;
      expect(document.elementFromPoint(localX, localY)).toBe(element);

      let pageX = localX;
      let pageY = localY;
      let win: Window = globalThis.window;
      while (win !== win.top) {
        const frame = win.frameElement;
        if (!frame) break;
        const frameRect = frame.getBoundingClientRect();
        const scale = new DOMMatrix(win.parent.getComputedStyle(frame).transform).a;
        pageX = pageX * scale + frameRect.left;
        pageY = pageY * scale + frameRect.top;
        win = win.parent;
      }

      // oxlint-disable id-length
      const session = cdp();
      await session.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: pageX,
        y: pageY
      });
      await session.send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: pageX,
        y: pageY,
        button: 'left',
        clickCount: 1
      });
      return async () => {
        await session.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: pageX,
          y: pageY,
          button: 'left',
          clickCount: 1
        });
      };
      // oxlint-enable id-length
    };

    const nudgeTransforms = (root: Element): [string, string] => {
      const steppers = contractElement(root, '.slider-steppers');
      const up = contractElement(steppers, '.slider-sort-icon-up');
      const down = contractElement(steppers, '.slider-sort-icon-down');
      return [getComputedStyle(up).transform, getComputedStyle(down).transform];
    };

    it('nudges only the up icon -2px while step-up is held and settles both on release', async () => {
      expect.hasAssertions();
      const { locator } = await render(Slider, { inputs: { value: 50 } });
      const host = locator.element();
      const stepUp = locator.getByTestId('slider-step-up');
      expect(nudgeTransforms(host)).toEqual(['none', 'none']);

      await pressStepper(stepUp);
      await expect.poll(() => nudgeTransforms(host)).toEqual(['matrix(1, 0, 0, 1, 0, -2)', 'none']);

      await releaseStepper(stepUp);
      await expect.poll(() => nudgeTransforms(host)).toEqual(['none', 'none']);
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '51');
    });

    it('nudges only the down icon +2px while step-down is held and settles both on release', async () => {
      expect.hasAssertions();
      const { locator } = await render(Slider, { inputs: { value: 50 } });
      const host = locator.element();
      const stepDown = locator.getByTestId('slider-step-down');
      expect(nudgeTransforms(host)).toEqual(['none', 'none']);

      await pressStepper(stepDown);
      await expect.poll(() => nudgeTransforms(host)).toEqual(['none', 'matrix(1, 0, 0, 1, 0, 2)']);

      await releaseStepper(stepDown);
      await expect.poll(() => nudgeTransforms(host)).toEqual(['none', 'none']);
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '49');
    });

    it('does not nudge either icon when the slider is disabled', async () => {
      const { locator } = await render(Slider, { inputs: { disabled: true, value: 50 } });
      const host = locator.element();
      const stepUp = locator.getByTestId('slider-step-up');

      const release = await pressStepperThroughCdp(stepUp);
      await expect.poll(() => stepUp.element().matches(':active')).toBe(true);
      expect(nudgeTransforms(host)).toEqual(['none', 'none']);

      await release();
      expect(nudgeTransforms(host)).toEqual(['none', 'none']);
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '50');
    });

    it('does not nudge either icon when the slider is read-only', async () => {
      const { locator } = await render(Slider, { inputs: { readonly: true, value: 50 } });
      const host = locator.element();
      const stepUp = locator.getByTestId('slider-step-up');
      expectPressPointOnStepper(stepUp);

      await pressStepper(stepUp);
      await expect.poll(() => stepUp.element().matches(':active')).toBe(true);
      expect(nudgeTransforms(host)).toEqual(['none', 'none']);

      await releaseStepper(stepUp);
      expect(nudgeTransforms(host)).toEqual(['none', 'none']);
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '50');
    });
  });

  describe('contract seam 1 — spinbutton ARIA bounds', () => {
    it('mirrors the range bounds onto the spinbutton with the contract defaults', async () => {
      const { locator } = await render(Slider);

      const spin = locator.getByRole('spinbutton');
      await expect.element(spin).toHaveAttribute('aria-valuemin', '0');
      await expect.element(spin).toHaveAttribute('aria-valuemax', '100');
      await expect.element(spin).toHaveAttribute('aria-valuenow', '0');
      await expect.element(spin).toHaveAttribute('aria-valuetext', '0');
      await expect.element(spin).toHaveAttribute('min', '0');
      await expect.element(spin).toHaveAttribute('max', '100');
      await expect.element(spin).toHaveAttribute('step', '1');
    });

    it('keeps the spinbutton bounds in sync with custom min, max, step and value', async () => {
      const { locator } = await render(Slider, {
        inputs: { min: 10, max: 90, step: 5, value: 30 }
      });

      const spin = locator.getByRole('spinbutton');
      await expect.element(spin).toHaveAttribute('aria-valuemin', '10');
      await expect.element(spin).toHaveAttribute('aria-valuemax', '90');
      await expect.element(spin).toHaveAttribute('aria-valuenow', '30');
      await expect.element(spin).toHaveAttribute('aria-valuetext', '30');
      await expect.element(spin).toHaveAttribute('min', '10');
      await expect.element(spin).toHaveAttribute('max', '90');
      await expect.element(spin).toHaveAttribute('step', '5');
      await expect.element(spin).toHaveValue('30');
    });
  });

  describe('contract seam 2 — spinbutton keyboard stepping', () => {
    const focusSpin = async (spin: Locator): Promise<void> => {
      await spin.click();
      await expect.element(spin).toHaveFocus();
    };

    it('steps one step per ArrowUp and ArrowDown', async () => {
      const { locator } = await render(Slider);
      const spin = locator.getByRole('spinbutton');
      const thumb = locator.getByRole('slider');
      await focusSpin(spin);

      await userEvent.keyboard('{ArrowUp}');
      await expect.element(spin).toHaveValue('1');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '1');

      await userEvent.keyboard('{ArrowDown}');
      await expect.element(spin).toHaveValue('0');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '0');
    });

    it('steps ten steps per Shift+Arrow key', async () => {
      const { locator } = await render(Slider);
      const spin = locator.getByRole('spinbutton');
      const thumb = locator.getByRole('slider');
      await focusSpin(spin);

      await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
      await expect.element(spin).toHaveValue('10');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '10');

      await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
      await expect.element(spin).toHaveValue('0');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '0');
    });

    it('jumps ten steps per PageUp and PageDown', async () => {
      const { locator } = await render(Slider);
      const spin = locator.getByRole('spinbutton');
      await focusSpin(spin);

      await userEvent.keyboard('{PageUp}');
      await expect.element(spin).toHaveValue('10');

      await userEvent.keyboard('{PageDown}');
      await expect.element(spin).toHaveValue('0');
    });

    it('multiplies every stepping key by a custom step', async () => {
      const { locator } = await render(Slider, { inputs: { step: 5 } });
      const spin = locator.getByRole('spinbutton');
      await focusSpin(spin);

      await userEvent.keyboard('{ArrowUp}');
      await expect.element(spin).toHaveValue('5');

      await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
      await expect.element(spin).toHaveValue('55');

      await userEvent.keyboard('{PageDown}');
      await expect.element(spin).toHaveValue('5');
    });

    it('snaps an off-step typed value onto the step grid when stepping', async () => {
      const { locator } = await render(Slider, { inputs: { step: 5 } });
      const spin = locator.getByRole('spinbutton');

      await spin.fill('7');
      await expect.element(spin).toHaveValue('7');

      await userEvent.keyboard('{ArrowUp}');
      await expect.element(spin).toHaveValue('10');
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '10');
    });

    it('clamps ArrowUp and PageUp at the upper bound', async () => {
      const { locator } = await render(Slider, {
        inputs: { min: 10, max: 90, value: 90 }
      });
      const spin = locator.getByRole('spinbutton');
      await focusSpin(spin);

      await userEvent.keyboard('{ArrowUp}');
      await expect.element(spin).toHaveValue('90');

      await userEvent.keyboard('{PageUp}');
      await expect.element(spin).toHaveValue('90');
    });

    it('clamps ArrowDown and PageDown at the lower bound', async () => {
      const { locator } = await render(Slider, {
        inputs: { min: 10, max: 90, value: 10 }
      });
      const spin = locator.getByRole('spinbutton');
      await focusSpin(spin);

      await userEvent.keyboard('{ArrowDown}');
      await expect.element(spin).toHaveValue('10');

      await userEvent.keyboard('{PageDown}');
      await expect.element(spin).toHaveValue('10');
    });

    it('prevents the default behavior of every stepping key', async () => {
      const { locator } = await render(Slider);
      const spinElement = locator.getByRole('spinbutton').element();

      expect(keydownPrevented(spinElement, 'ArrowUp')).toBe(true);
      expect(keydownPrevented(spinElement, 'ArrowDown')).toBe(true);
      expect(keydownPrevented(spinElement, 'PageUp')).toBe(true);
      expect(keydownPrevented(spinElement, 'PageDown')).toBe(true);
    });

    it('continues to commit the typed value with Enter', async () => {
      const { locator } = await render(Slider);
      const spin = locator.getByRole('spinbutton');

      await spin.fill('42');
      await userEvent.keyboard('{Enter}');

      await expect.element(spin).toHaveValue('42');
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '42');
    });

    it('ignores every stepping key when disabled', async () => {
      const { locator } = await render(Slider, {
        inputs: { disabled: true, value: 20 }
      });
      const spin = locator.getByRole('spinbutton');
      const spinElement = spin.element();

      dispatchKeydown(spinElement, 'ArrowUp');
      dispatchKeydown(spinElement, 'ArrowDown');
      dispatchKeydown(spinElement, 'PageUp');
      dispatchKeydown(spinElement, 'PageDown');

      await expect.element(spin).toHaveValue('20');
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '20');
    });

    it('ignores every stepping key when readonly', async () => {
      const { locator } = await render(Slider, {
        inputs: { readonly: true, value: 20 }
      });
      const spin = locator.getByRole('spinbutton');
      await focusSpin(spin);

      await userEvent.keyboard('{ArrowUp}');
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{PageUp}');
      await userEvent.keyboard('{PageDown}');

      await expect.element(spin).toHaveValue('20');
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '20');
    });
  });

  describe('interaction guard — capture-phase stopping', () => {
    it('seam 1: stops keydown at the host in capture phase when readonly, leaving thumb and spinbutton unchanged', async () => {
      const { locator } = await render(Slider, { inputs: { readonly: true, value: 20 } });
      const thumb = locator.getByRole('slider');
      const onThumbKeydown = watchEvent(thumb.element(), 'keydown');

      dispatchKeydown(thumb.element(), 'ArrowRight');

      expect(onThumbKeydown).not.toHaveBeenCalled();
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '20');
      await expect.element(locator.getByRole('spinbutton')).toHaveValue('20');
    });

    it('seam 2: stops pointerdown at the host in capture phase when readonly, leaving value and thumb position unchanged', async () => {
      const { locator } = await render(Slider, { inputs: { readonly: true, value: 20 } });
      const track = locator.getByTestId('slider-track');
      const onTrackPointerdown = watchEvent(track.element(), 'pointerdown');

      dispatchPointerDownCenter(track.element());

      expect(onTrackPointerdown).not.toHaveBeenCalled();
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '20');
      await expect.element(locator.getByRole('spinbutton')).toHaveValue('20');
    });

    it('seam 3: stops keydown at the host in capture phase when disabled, leaving the value unchanged', async () => {
      const { locator } = await render(Slider, { inputs: { disabled: true, value: 20 } });
      const thumb = locator.getByRole('slider');
      const onThumbKeydown = watchEvent(thumb.element(), 'keydown');

      dispatchKeydown(thumb.element(), 'ArrowRight');

      expect(onThumbKeydown).not.toHaveBeenCalled();
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '20');
      await expect.element(locator.getByRole('spinbutton')).toHaveValue('20');
    });

    it('seam 3: stops pointerdown at the host in capture phase when disabled, leaving the value unchanged', async () => {
      const { locator } = await render(Slider, { inputs: { disabled: true, value: 20 } });
      const track = locator.getByTestId('slider-track');
      const onTrackPointerdown = watchEvent(track.element(), 'pointerdown');

      dispatchPointerDownCenter(track.element());

      expect(onTrackPointerdown).not.toHaveBeenCalled();
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '20');
      await expect.element(locator.getByRole('spinbutton')).toHaveValue('20');
    });

    it('seam 4: lets keydown reach the thumb and step the value when neither readonly nor disabled', async () => {
      const { locator } = await render(Slider, { inputs: { readonly: false, value: 20 } });
      const thumb = locator.getByRole('slider');
      const onThumbKeydown = watchEvent(thumb.element(), 'keydown');

      thumb.element().focus();
      await expect.element(thumb).toHaveFocus();
      dispatchKeydown(thumb.element(), 'ArrowRight');

      expect(onThumbKeydown).toHaveBeenCalledOnce();
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '21');
      await expect.element(locator.getByRole('spinbutton')).toHaveValue('21');
    });

    it('seam 4: lets pointerdown reach the track and set the proportional value when neither readonly nor disabled', async () => {
      const { locator } = await render(Slider, {
        inputs: { readonly: false, disabled: false, value: 20 }
      });
      const track = locator.getByTestId('slider-track');
      const onTrackPointerdown = watchEvent(track.element(), 'pointerdown');

      dispatchPointerDownCenter(track.element());

      expect(onTrackPointerdown).toHaveBeenCalledOnce();
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '50');
      await expect.element(locator.getByRole('spinbutton')).toHaveValue('50');
    });

    it('seam 5: blocks keydown and pointerdown when readonly is driven by a template binding', async () => {
      const isReadonly = signal(false);
      const { locator } = await render(ReadonlyBindingHost, { inputs: { isReadonly } });
      const thumb = locator.getByRole('slider');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '20');

      isReadonly.set(true);
      await expect.element(locator.getByTestId('guarded-slider')).toHaveAttribute('data-readonly');
      await expect.element(thumb).toHaveAttribute('aria-readonly', 'true');

      const onThumbKeydown = watchEvent(thumb.element(), 'keydown');
      const track = locator.getByTestId('slider-track');
      const onTrackPointerdown = watchEvent(track.element(), 'pointerdown');

      dispatchKeydown(thumb.element(), 'ArrowRight');
      dispatchPointerDownCenter(track.element());

      expect(onThumbKeydown).not.toHaveBeenCalled();
      expect(onTrackPointerdown).not.toHaveBeenCalled();
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '20');
      await expect.element(locator.getByRole('spinbutton')).toHaveValue('20');
    });

    it('seam 5: blocks keydown and pointerdown when readonly comes from Signal Forms', async () => {
      const { locator, isReadonly } = await mountFieldFormHost();
      const thumb = locator.getByRole('slider');
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '0');

      isReadonly.set(true);
      await expect.element(locator.getByTestId('slider')).toHaveAttribute('data-readonly');
      await expect.element(thumb).toHaveAttribute('aria-readonly', 'true');

      const onThumbKeydown = watchEvent(thumb.element(), 'keydown');
      const track = locator.getByTestId('slider-track');
      const onTrackPointerdown = watchEvent(track.element(), 'pointerdown');

      dispatchKeydown(thumb.element(), 'ArrowRight');
      dispatchPointerDownCenter(track.element());

      expect(onThumbKeydown).not.toHaveBeenCalled();
      expect(onTrackPointerdown).not.toHaveBeenCalled();
      await expect.element(thumb).toHaveAttribute('aria-valuenow', '0');
      await expect.element(locator.getByRole('spinbutton')).toHaveValue('0');
    });

    it('seam 6: removes both capture listeners when the slider host is destroyed', async () => {
      expect.hasAssertions();
      const { locator, fixture } = await render(Slider, {
        inputs: { readonly: true, value: 20 }
      });
      const thumbElement = locator.getByRole('slider').element();
      const trackElement = locator.getByTestId('slider-track').element();
      const onThumbKeydown = watchEvent(thumbElement, 'keydown');
      const onTrackPointerdown = watchEvent(trackElement, 'pointerdown');
      await expect.element(locator.getByRole('slider')).toHaveAttribute('aria-valuenow', '20');

      fixture.destroy();

      dispatchKeydown(thumbElement, 'ArrowRight');
      dispatchPointerDownCenter(trackElement);

      expect(onThumbKeydown).toHaveBeenCalledOnce();
      expect(onTrackPointerdown).toHaveBeenCalledOnce();
    });
  });
});
