import { Component, input, output, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { TestId } from '@dragone/ui/utils';

import { Button, type ButtonSize, type ButtonSemantic } from './button';

@Component({
  imports: [Button],
  template: `
    <button
      drgnButton
      [semantic]="semantic()"
      [size]="size()"
      [iconOnly]="isIconOnly()"
      [disabled]="isDisabled()"
      [status]="status()"
      (click)="clickCta.emit()"
    >
      Dragone
    </button>
  `
})
class TestHostComponent {
  readonly semantic = input<ButtonSemantic>('primary');
  readonly size = input<ButtonSize>('large');
  readonly isIconOnly = input(false);
  readonly isDisabled = input(false);
  readonly status = input<'neutral' | 'danger'>('neutral');
  readonly clickCta = output<void>();
}

@Component({
  imports: [Button, TestId],
  template: `
    <button drgnButton>
      <span slot="leading" class="test-icon" drgnTestId="button-leading-icon">*</span>
      Dragone
      <span slot="trailing" class="test-icon" drgnTestId="button-trailing-icon">*</span>
    </button>
  `
})
class TestHostWithIcons {}

@Component({
  imports: [Button],
  template: ` <button drgnButton labelClass="drgn-label-md-600">Dragone</button> `
})
class TestHostCustomLabel {}

@Component({
  imports: [Button],
  template: ` <button drgnButton iconOnly><span class="test-icon">*</span></button> `
})
class TestHostIconOnly {}

describe(Button, () => {
  const size = signal<ButtonSize>('large');
  const isIconOnly = signal<boolean>(false);
  const semantic = signal<ButtonSemantic>('primary');
  const isDisabled = signal<boolean>(false);
  const status = signal<'neutral' | 'danger'>('neutral');
  const clickSpy = vi.fn<() => void>();

  afterEach(() => {
    size.set('large');
    isIconOnly.set(false);
    semantic.set('primary');
    isDisabled.set(false);
    status.set('neutral');
    clickSpy.mockClear();
  });

  it('should create with default properties', async () => {
    const { locator } = await render(TestHostComponent, {
      inputs: { size, isIconOnly, semantic, isDisabled }
    });
    const button = locator.getByRole('button');

    await expect.element(button).toBeTruthy();
    await expect.element(button).toHaveAttribute('data-size', 'large');
    await expect.element(button).not.toHaveAttribute('data-icon-only');
    await expect.element(button).toHaveAttribute('data-semantic', 'primary');
  });

  it('should change size', async () => {
    const { locator } = await render(TestHostComponent, {
      inputs: { size }
    });
    size.set('medium');

    await expect.element(locator.getByRole('button')).toHaveAttribute('data-size', 'medium');
  });

  it('should change isIconOnly', async () => {
    const { locator } = await render(TestHostComponent, {
      inputs: { isIconOnly }
    });
    isIconOnly.set(true);

    await expect.element(locator.getByRole('button')).toHaveAttribute('data-icon-only');
  });

  it('should change variant', async () => {
    const { locator } = await render(TestHostComponent, {
      inputs: { size, isIconOnly, semantic, isDisabled, status }
    });
    status.set('danger');

    await expect.element(locator.getByRole('button')).toHaveAttribute('data-status', 'danger');
  });

  it('should disable the button', async () => {
    const { locator } = await render(TestHostComponent, {
      inputs: { size, isIconOnly, semantic, isDisabled }
    });
    isDisabled.set(true);
    const btnLocator = locator.getByRole('button');

    await expect.element(btnLocator).toBeDisabled();
    await expect.element(btnLocator).toHaveAttribute('data-disabled');
  });

  it('should emit native click event', async () => {
    const { locator } = await render(TestHostComponent, {
      inputs: { size, isIconOnly, semantic, isDisabled },
      outputs: { clickCta: clickSpy }
    });
    await locator.getByRole('button').click();

    expect(clickSpy).toHaveBeenCalledOnce();
  });

  it('should apply the label class only to the text, not to slot icons', async () => {
    const { locator } = await render(TestHostWithIcons);

    // The text is wrapped in a span carrying the typography class
    const label = locator.getByTestId('button-label');

    await expect.element(label).toHaveTextContent('Dragone');
    await expect.element(label).toHaveClass('drgn-label-md-700');

    // Slot icons are not wrapped and do not carry the typography class
    const leadingIcon = locator.getByTestId('button-leading-icon');
    const trailingIcon = locator.getByTestId('button-trailing-icon');

    await expect.element(leadingIcon).not.toHaveClass('drgn-label-md-700');
    await expect.element(trailingIcon).not.toHaveClass('drgn-label-md-700');
  });

  it('should allow overriding the label typography class', async () => {
    const { locator } = await render(TestHostCustomLabel);

    const label = locator.getByTestId('button-label');

    await expect.element(label).toHaveTextContent('Dragone');
    await expect.element(label).toHaveClass('drgn-label-md-600');
  });

  it('should not let the label wrapper add height in icon-only mode', async () => {
    const { fixture, locator } = await render(TestHostIconOnly);
    const button = locator.getByRole('button');

    await expect.element(button).toHaveAttribute('data-icon-only');

    await fixture.whenStable();

    const wrapper = locator.getByTestId('button-label').element();
    expect(getComputedStyle(wrapper).display).toBe('contents');
  });
});
