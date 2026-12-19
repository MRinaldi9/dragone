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

async function mountButton() {
  const semantic = signal<ButtonSemantic>('primary');
  const size = signal<ButtonSize>('large');
  const isIconOnly = signal(false);
  const isDisabled = signal(false);
  const status = signal<'neutral' | 'danger'>('neutral');
  const clickCta = vi.fn<() => void>();

  const { locator } = await render(TestHostComponent, {
    inputs: { semantic, size, isIconOnly, isDisabled, status },
    outputs: { clickCta }
  });

  return { locator, semantic, size, isIconOnly, isDisabled, status, clickCta };
}

describe(Button, () => {
  it('creates with default properties', async () => {
    const { locator } = await mountButton();
    const button = locator.getByRole('button');

    await expect.element(button).toBeVisible();
    await expect.element(button).toHaveAttribute('data-size', 'large');
    await expect.element(button).not.toHaveAttribute('data-icon-only');
    await expect.element(button).toHaveAttribute('data-semantic', 'primary');
  });

  it('changes size', async () => {
    const { locator, size } = await mountButton();

    size.set('medium');

    await expect.element(locator.getByRole('button')).toHaveAttribute('data-size', 'medium');
  });

  it('changes isIconOnly', async () => {
    const { locator, isIconOnly } = await mountButton();

    isIconOnly.set(true);

    await expect.element(locator.getByRole('button')).toHaveAttribute('data-icon-only');
  });

  it('changes status', async () => {
    const { locator, status } = await mountButton();

    status.set('danger');

    await expect.element(locator.getByRole('button')).toHaveAttribute('data-status', 'danger');
  });

  it('disables the button', async () => {
    const { locator, isDisabled } = await mountButton();
    const button = locator.getByRole('button');

    isDisabled.set(true);

    await expect.element(button).toBeDisabled();
    await expect.element(button).toHaveAttribute('data-disabled');
  });

  it('emits clickCta on click', async () => {
    const { locator, clickCta } = await mountButton();

    await locator.getByRole('button').click();

    expect(clickCta).toHaveBeenCalledOnce();
  });

  it('applies the label class only to the text, not to slot icons', async () => {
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

  it('allows overriding the label typography class', async () => {
    const { locator } = await render(TestHostCustomLabel);

    const label = locator.getByTestId('button-label');

    await expect.element(label).toHaveTextContent('Dragone');
    await expect.element(label).toHaveClass('drgn-label-md-600');
  });

  it('does not let the label wrapper add height in icon-only mode', async () => {
    const { locator } = await render(TestHostIconOnly);
    const button = locator.getByRole('button');

    await expect.element(button).toHaveAttribute('data-icon-only');

    const wrapper = locator.getByTestId('button-label');
    await expect.poll(() => getComputedStyle(wrapper.element()).display).toBe('contents');
  });
});
