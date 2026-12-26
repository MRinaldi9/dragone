import { Component, input, output, resource, signal, viewChild } from '@angular/core';
import {
  disabled,
  form,
  FormField,
  hidden,
  readonly,
  required,
  validate,
  validateAsync,
  type ValidationError
} from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';
import { userEvent } from 'vitest/browser';

import { FormItem } from '@dragone/ui/form-item';
import { TestId } from '@dragone/ui/utils';

import { RadioItem } from '../radio-item/radio-item';
import { RadioGroup } from './radio-group';
import { RadioGroupReadonlyGuard } from './readonly-guard';

const checkedItems = (items: Element[]): Element[] =>
  items.filter(item => item.getAttribute('aria-checked') === 'true');

const rovingTabStops = (items: Element[]): Element[] =>
  items.filter(item => item.getAttribute('tabindex') === '0');

@Component({
  imports: [RadioGroup, RadioItem, TestId],
  template: `
    <span data-testid="focus-sentinel" tabindex="-1"></span>
    <drgn-radio-group
      drgnTestId="radio-group"
      orientation="vertical"
      [disabled]="disabled()"
      [readonly]="readonly()"
      [value]="value()"
      (valueChange)="value.set($event)"
    >
      <drgn-radio-item drgnTestId="radio-item" value="option1">Opzione 1</drgn-radio-item>
      <drgn-radio-item drgnTestId="radio-item" value="option2">Opzione 2</drgn-radio-item>
      <drgn-radio-item drgnTestId="radio-item" value="option3">Opzione 3</drgn-radio-item>
    </drgn-radio-group>
    <span data-testid="value">{{ value() }}</span>
  `
})
class RadioGroupTest {
  disabled = input(false);
  readonly = input(false);
  value = signal<string | null>(null);
  readonly group = viewChild.required(RadioGroup);
  readonly guard = viewChild(RadioGroupReadonlyGuard);
}

async function mountRadioGroup() {
  const disabled = signal(false);
  const readonly = signal(false);

  const { locator, componentClassInstance } = await render(RadioGroupTest, {
    inputs: { disabled, readonly }
  });

  return {
    locator,
    disabled,
    readonly,
    value: componentClassInstance.value,
    group: componentClassInstance.group,
    guard: componentClassInstance.guard
  };
}

@Component({
  imports: [RadioGroup, RadioItem, FormItem, FormField, TestId],
  template: `
    <drgn-form-item label="Scegli" description="Scegli tra le opzioni">
      <drgn-radio-group
        drgnTestId="radio-group"
        [formField]="form.choice"
        (valueChange)="valueChange.emit()"
        (touch)="touch.emit()"
      >
        <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
        <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
        <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
      </drgn-radio-group>
    </drgn-form-item>
    <span data-testid="form-value">{{ form.choice().value() }}</span>
    <span data-testid="form-touched">{{ form.choice().touched() }}</span>
    <button data-testid="outside">Fuori</button>
    <button data-testid="reset" (click)="radioGroup().reset()">Ripristina</button>
  `
})
class RadioFieldHost {
  readonly hasError = input(false);
  readonly isRequired = input(false);
  readonly isDisabled = input(false);
  readonly isReadonly = input(false);
  readonly isHidden = input(false);
  readonly valueChange = output<void>();
  readonly touch = output<void>();
  readonly radioGroup = viewChild.required(RadioGroup);
  readonly guard = viewChild(RadioGroupReadonlyGuard);
  readonly root = signal<{ choice: string | null }>({ choice: 'option1' });
  readonly form = form(this.root, schema => {
    required(schema.choice, { when: this.isRequired, message: 'Campo obbligatorio' });
    disabled(schema.choice, { when: this.isDisabled });
    readonly(schema.choice, { when: this.isReadonly });
    hidden(schema.choice, { when: this.isHidden });
    validate(schema.choice, () =>
      this.hasError() ? { kind: 'server', message: 'Opzione non valida' } : null
    );
  });
}

@Component({
  imports: [RadioGroup, RadioItem, FormField],
  template: `
    <drgn-radio-group [formField]="form.choice">
      <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
      <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
      <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
    </drgn-radio-group>
  `
})
class PendingRadioFieldHost {
  readonly checking = input(false);
  readonly gate = input<Promise<void>>();
  readonly radioGroup = viewChild.required(RadioGroup);
  readonly form = form(signal<{ choice: string | null }>({ choice: 'option1' }), schema => {
    validateAsync(schema.choice, {
      params: context => context.value(),
      when: () => this.checking(),
      factory: params =>
        resource({
          params,
          loader: async () => {
            await this.gate();
            return null;
          }
        }),
      onSuccess: () => null,
      onError: () => null
    });
  });
}

@Component({
  imports: [RadioGroup, RadioItem],
  template: `
    <drgn-radio-group
      [errors]="errors"
      [invalid]="true"
      [pending]="true"
      [touched]="true"
      [dirty]="true"
      [required]="true"
    >
      <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
      <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
    </drgn-radio-group>
  `
})
class RadioStateInputsHost {
  readonly errors: readonly ValidationError.WithOptionalFieldTree[] = [
    { kind: 'required', message: 'Campo obbligatorio' }
  ];
  readonly radioGroup = viewChild.required(RadioGroup);
}

@Component({
  imports: [RadioGroup, RadioItem],
  template: `
    <drgn-radio-group>
      <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
      <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
      <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
    </drgn-radio-group>
    <button data-testid="reset" (click)="group().reset()">Ripristina</button>
  `
})
class UnboundRadioGroupHost {
  readonly group = viewChild.required(RadioGroup);
}

async function mountRadioFieldFormHost() {
  const hasError = signal(false);
  const isRequired = signal(false);
  const isDisabled = signal(false);
  const isReadonly = signal(false);
  const isHidden = signal(false);
  const touch = vi.fn<() => void>();
  const valueChange = vi.fn<(event: unknown) => void>();

  const { locator, componentClassInstance } = await render(RadioFieldHost, {
    inputs: { hasError, isRequired, isDisabled, isReadonly, isHidden },
    outputs: { touch, valueChange }
  });

  return {
    locator,
    host: componentClassInstance,
    hasError,
    isRequired,
    isDisabled,
    isReadonly,
    isHidden,
    touch,
    valueChange
  };
}

@Component({
  imports: [RadioGroup, RadioItem, TestId],
  template: `
    <drgn-radio-group
      drgnTestId="radio-group"
      [orientation]="orientation()"
      [readonly]="readonly()"
      (valueChange)="value.set($event)"
    >
      <drgn-radio-item drgnTestId="radio-item" value="option1">Opzione 1</drgn-radio-item>
      <drgn-radio-item drgnTestId="radio-item" value="option2" [disabled]="true">
        Opzione 2
      </drgn-radio-item>
      <drgn-radio-item drgnTestId="radio-item" value="option3">Opzione 3</drgn-radio-item>
    </drgn-radio-group>
    <span data-testid="value">{{ value() }}</span>
  `
})
class DisabledSiblingReadonlyHost {
  readonly orientation = input<'horizontal' | 'vertical'>('vertical');
  readonly readonly = input(false);
  readonly value = signal<string | null>(null);
}

async function mountDisabledSiblingGroup(orientation: 'horizontal' | 'vertical' = 'vertical') {
  const readonly = signal(false);

  const { locator, componentClassInstance } = await render(DisabledSiblingReadonlyHost, {
    inputs: { readonly, orientation: signal(orientation) }
  });

  return {
    locator,
    readonly,
    value: componentClassInstance.value
  };
}

@Component({
  imports: [RadioGroup, RadioItem, FormItem, FormField, TestId],
  template: `
    <drgn-form-item label="Scegli" [description]="description()">
      <drgn-radio-group drgnTestId="radio-group" [formField]="form.choice">
        <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
        <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
      </drgn-radio-group>
    </drgn-form-item>
  `
})
class DescriptionChangeHost {
  readonly description = input('Scegli tra le opzioni');
  readonly root = signal<{ choice: string | null }>({ choice: 'option1' });
  readonly form = form(this.root);
}

describe(RadioGroup, () => {
  it('exposes the contract test ids on the group, items, indicator and title', async () => {
    const { locator } = await mountRadioGroup();

    await expect.element(locator.getByTestId('radio-group')).toBeVisible();
    expect(locator.getByTestId('radio-item').elements()).toHaveLength(3);
    expect(locator.getByTestId('radio-indicator').elements()).toHaveLength(3);
    expect(locator.getByTestId('radio-title').elements()).toHaveLength(3);
  });

  it('focuses and selects the first radio item on keyboard navigation', async () => {
    const { locator } = await mountRadioGroup();
    const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });

    await userEvent.tab();

    await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');
    await expect.element(firstItem).toHaveFocus();
  });

  it('focuses and selects the next radio item with ArrowDown', async () => {
    const { locator } = await mountRadioGroup();
    const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });

    await userEvent.tab();
    await userEvent.keyboard('[ArrowDown]');

    await expect.element(secondItem).toHaveAttribute('aria-checked', 'true');
    await expect.element(secondItem).toHaveFocus();
  });

  it('keeps the roving tabindex on exactly one radio item', async () => {
    const { locator } = await mountRadioGroup();

    await userEvent.tab();
    expect(rovingTabStops(locator.getByRole('radio').elements())).toHaveLength(1);

    await userEvent.keyboard('[ArrowDown]');
    expect(rovingTabStops(locator.getByRole('radio').elements())).toHaveLength(1);
    await expect.element(locator.getByRole('radio', { name: 'Opzione 2' })).toHaveFocus();
  });

  it('does not change selection when disabled', async () => {
    const { locator, disabled } = await mountRadioGroup();
    const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });

    disabled.set(true);
    await expect.element(firstItem).toHaveAttribute('aria-disabled', 'true');

    await userEvent.tab();

    await expect.element(firstItem).toHaveAttribute('aria-checked', 'false');
  });

  it('keeps the model value when readonly', async () => {
    const { locator, readonly, value } = await mountRadioGroup();
    const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });
    const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });

    readonly.set(true);
    await expect.element(firstItem).toHaveAttribute('readonly');

    await userEvent.tab();

    await expect.element(firstItem).toHaveFocus();
    await expect.element(firstItem).toHaveAttribute('aria-checked', 'false');
    await expect.poll(() => locator.getByTestId('value').element().textContent ?? '').toBe('');

    readonly.set(false);
    value.set('option1');
    await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');

    readonly.set(true);
    await expect.element(firstItem).toHaveAttribute('readonly');
    await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');

    locator.getByTestId('focus-sentinel').element().focus();
    await userEvent.tab();

    await expect.element(firstItem).toHaveFocus();
    await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');
    await expect.element(locator.getByTestId('value')).toHaveTextContent('option1');

    await userEvent.keyboard('[ArrowDown]');

    await expect.element(secondItem).toHaveFocus();
    await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');
    await expect.element(secondItem).toHaveAttribute('aria-checked', 'false');
    await expect.element(locator.getByTestId('value')).toHaveTextContent('option1');
  });

  it('focuses the first radio item through focus()', async () => {
    const { locator, group } = await mountRadioGroup();

    group().focus();

    await expect.element(locator.getByRole('radio', { name: 'Opzione 1' })).toHaveFocus();
  });

  describe('[formField]', () => {
    it('checks exactly the item matching the initial model value', async () => {
      const { locator } = await mountRadioFieldFormHost();

      await expect
        .element(locator.getByRole('radio', { name: 'Opzione 1' }))
        .toHaveAttribute('aria-checked', 'true');
      await expect.element(locator.getByTestId('form-value')).toHaveTextContent('option1');
      expect(checkedItems(locator.getByRole('radio').elements())).toHaveLength(1);
    });

    it('keeps the bound value and the checked item in sync in both directions', async () => {
      const { locator, host } = await mountRadioFieldFormHost();
      const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });
      const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });
      const thirdItem = locator.getByRole('radio', { name: 'Opzione 3' });

      await secondItem.click();

      await expect.element(secondItem).toHaveAttribute('aria-checked', 'true');
      await expect.element(firstItem).toHaveAttribute('aria-checked', 'false');
      await expect.element(locator.getByTestId('form-value')).toHaveTextContent('option2');
      await expect.poll(() => host.form.choice().value()).toBe('option2');

      host.root.set({ choice: 'option3' });

      await expect.element(thirdItem).toHaveAttribute('aria-checked', 'true');
      await expect.element(secondItem).toHaveAttribute('aria-checked', 'false');
      await expect.element(locator.getByTestId('form-value')).toHaveTextContent('option3');
    });

    it('emits touch once when focus leaves every radio item and marks the field touched', async () => {
      const { locator, touch } = await mountRadioFieldFormHost();

      await userEvent.tab();
      expect(touch).not.toHaveBeenCalled();
      await expect.element(locator.getByTestId('form-touched')).toHaveTextContent('false');

      await locator.getByRole('radio', { name: 'Opzione 2' }).click();
      expect(touch).not.toHaveBeenCalled();
      await expect.element(locator.getByTestId('form-touched')).toHaveTextContent('false');

      await locator.getByTestId('outside').click();
      expect(touch).toHaveBeenCalledOnce();
      await expect.element(locator.getByTestId('form-touched')).toHaveTextContent('true');
    });

    it('receives required from the schema and marks the host aria-required', async () => {
      const { locator, host, isRequired } = await mountRadioFieldFormHost();
      const group = locator.getByRole('radiogroup');
      await expect.element(group).not.toHaveAttribute('aria-required');

      isRequired.set(true);

      await expect.element(group).toHaveAttribute('aria-required', 'true');
      await expect.poll(() => host.radioGroup().required()).toBe(true);
    });

    it('receives disabled from the schema and blocks pointer and keyboard selection', async () => {
      const { locator, isDisabled } = await mountRadioFieldFormHost();
      const group = locator.getByRole('radiogroup');
      const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });
      await expect.element(group).not.toHaveAttribute('data-disabled');

      isDisabled.set(true);

      await expect.element(group).toHaveAttribute('data-disabled');
      await expect.element(secondItem).toHaveAttribute('aria-disabled', 'true');

      (secondItem.element() as HTMLElement).click();

      await expect.element(secondItem).toHaveAttribute('aria-checked', 'false');
      await expect.element(locator.getByTestId('form-value')).toHaveTextContent('option1');

      await userEvent.tab();
      await userEvent.keyboard('[ArrowDown]');
      await expect.element(secondItem).toHaveAttribute('aria-checked', 'false');
      await expect.element(locator.getByTestId('form-value')).toHaveTextContent('option1');
    });

    it('receives readonly from the schema and blocks keyboard selection while focus moves', async () => {
      const { locator, host, isReadonly } = await mountRadioFieldFormHost();
      const group = locator.getByRole('radiogroup');
      const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });
      const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });
      await expect.element(group).not.toHaveAttribute('aria-readonly');

      isReadonly.set(true);

      await expect.element(group).toHaveAttribute('readonly');
      await expect.element(group).toHaveAttribute('aria-readonly', 'true');
      await expect.poll(() => host.radioGroup().readonly()).toBe(true);

      await userEvent.tab();
      await expect.element(firstItem).toHaveFocus();
      await userEvent.keyboard('[ArrowDown]');
      await expect.element(secondItem).toHaveFocus();
      await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');
      await expect.element(secondItem).toHaveAttribute('aria-checked', 'false');
      await expect.poll(() => host.form.choice().value()).toBe('option1');

      await userEvent.keyboard(' ');
      await userEvent.keyboard('{Enter}');
      await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');
      await expect.element(secondItem).toHaveAttribute('aria-checked', 'false');
      await expect.poll(() => host.form.choice().value()).toBe('option1');
    });

    it('receives hidden from the schema and applies the hidden attribute', async () => {
      const { locator, host, isHidden } = await mountRadioFieldFormHost();
      const group = locator.getByTestId('radio-group');
      await expect.element(group).not.toHaveAttribute('hidden');

      isHidden.set(true);

      await expect.element(group).toHaveAttribute('hidden');
      await expect.poll(() => host.radioGroup().hidden()).toBe(true);
    });

    it('feeds errors and invalid from a failing validator and marks the host invalid', async () => {
      const { locator, host, hasError } = await mountRadioFieldFormHost();
      const group = locator.getByTestId('radio-group');
      await expect.element(group).not.toHaveAttribute('data-invalid');

      hasError.set(true);

      await expect.element(group).toHaveAttribute('data-invalid');
      await expect.element(group).toHaveAttribute('aria-invalid', 'true');
      await expect
        .poll(() =>
          host
            .radioGroup()
            .errors()
            .map(error => error.kind)
        )
        .toEqual(['server']);
      await expect.poll(() => host.radioGroup().invalid()).toBe(true);
    });

    it('receives pending from an async validator and marks the host aria-busy', async () => {
      let openGate: (() => void) | undefined;
      const gate = new Promise<void>(resolve => {
        openGate = resolve;
      });
      onTestFinished(() => openGate?.());

      const checking = signal(false);
      const { locator, componentClassInstance } = await render(PendingRadioFieldHost, {
        inputs: { checking, gate }
      });
      const group = locator.getByRole('radiogroup');
      await expect.element(group).not.toHaveAttribute('aria-busy');
      await expect.element(group).not.toHaveAttribute('data-pending');

      checking.set(true);

      await expect.element(group).toHaveAttribute('aria-busy', 'true');
      await expect.element(group).toHaveAttribute('data-pending');
      await expect.poll(() => componentClassInstance.radioGroup().pending()).toBe(true);

      openGate?.();

      await expect.element(group).not.toHaveAttribute('aria-busy');
    });

    it('receives the field name and reflects it on the host name attribute', async () => {
      const { locator, host } = await mountRadioFieldFormHost();
      const hostName = () => locator.getByRole('radiogroup').element().getAttribute('name') ?? '';

      await expect.poll(hostName).toMatch(/\.choice$/);
      await expect.poll(() => host.radioGroup().name()).toMatch(/\.choice$/);
    });

    it('re-syncs the UI with the current model value through reset without emitting valueChange', async () => {
      const { locator, valueChange } = await mountRadioFieldFormHost();
      const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });

      await secondItem.click();
      await expect.element(secondItem).toHaveAttribute('aria-checked', 'true');
      await expect.element(locator.getByTestId('form-value')).toHaveTextContent('option2');
      valueChange.mockClear();

      await locator.getByTestId('reset').click();

      await expect.element(secondItem).toHaveAttribute('aria-checked', 'true');
      await expect.element(locator.getByTestId('form-value')).toHaveTextContent('option2');
      expect(checkedItems(locator.getByRole('radio').elements())).toHaveLength(1);
      expect(valueChange).not.toHaveBeenCalled();
    });

    it('clears the selection when reset runs on an unbound group', async () => {
      const { locator } = await render(UnboundRadioGroupHost);
      const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });

      await secondItem.click();
      await expect.element(secondItem).toHaveAttribute('aria-checked', 'true');

      await locator.getByTestId('reset').click();

      await expect.element(secondItem).toHaveAttribute('aria-checked', 'false');
      expect(checkedItems(locator.getByRole('radio').elements())).toHaveLength(0);
    });

    it('keeps the model value when the schema makes the field readonly', async () => {
      const { locator, host, isReadonly } = await mountRadioFieldFormHost();
      const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });
      const group = locator.getByTestId('radio-group');
      await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');

      isReadonly.set(true);

      await expect.element(group).toHaveAttribute('readonly');
      await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');
      await expect.poll(() => host.form.choice().value()).toBe('option1');
      expect(getComputedStyle(group.element()).pointerEvents).toBe('none');
    });

    it('declares errors, invalid, pending, touched, dirty and required as inputs', async () => {
      const { locator, componentClassInstance } = await render(RadioStateInputsHost);
      const group = locator.getByRole('radiogroup');
      const radioGroup = componentClassInstance.radioGroup();

      await expect.element(group).toHaveAttribute('data-invalid');
      await expect.element(group).toHaveAttribute('data-pending');
      await expect.element(group).toHaveAttribute('aria-busy', 'true');

      expect(radioGroup.errors()).toEqual([{ kind: 'required', message: 'Campo obbligatorio' }]);
      expect(radioGroup.invalid()).toBe(true);
      expect(radioGroup.pending()).toBe(true);
      expect(radioGroup.touched()).toBe(true);
      expect(radioGroup.dirty()).toBe(true);
      expect(radioGroup.required()).toBe(true);
    });

    it('references the field label and description from the radiogroup host', async () => {
      const { locator } = await mountRadioFieldFormHost();
      const group = locator.getByRole('radiogroup');
      const label = locator.getByTestId('form-item-label');
      const description = locator.getByTestId('form-item-description');
      const labelledBy = () => group.element().getAttribute('aria-labelledby') ?? '';
      const describedBy = () => group.element().getAttribute('aria-describedby') ?? '';

      await expect.poll(labelledBy).toContain(label.element().id);
      await expect.poll(describedBy).toContain(description.element().id);
    });

    it('adds the field error container to the host aria-describedby once touched', async () => {
      const { locator, hasError } = await mountRadioFieldFormHost();
      hasError.set(true);
      const group = locator.getByRole('radiogroup');

      await locator.getByRole('radio', { name: 'Opzione 1' }).click();
      await locator.getByTestId('outside').click();

      const errors = locator.getByTestId('form-item-errors');
      await expect.element(errors).toBeInTheDocument();
      const describedBy = () => group.element().getAttribute('aria-describedby') ?? '';
      await expect.poll(describedBy).toContain(errors.element().id);
    });

    it('keeps the host aria-describedby exactly the description and errors ids once touched', async () => {
      const { locator, hasError } = await mountRadioFieldFormHost();
      hasError.set(true);
      const group = locator.getByRole('radiogroup');
      const description = locator.getByTestId('form-item-description');

      await locator.getByRole('radio', { name: 'Opzione 1' }).click();
      await locator.getByTestId('outside').click();

      const errors = locator.getByTestId('form-item-errors');
      await expect.element(errors).toBeInTheDocument();
      const error = locator.getByTestId('form-item-error');
      await expect.element(error).toBeInTheDocument();
      const errorId = error.element().id;

      const describedBy = () => group.element().getAttribute('aria-describedby') ?? '';
      const withoutErrorElement = () =>
        describedBy()
          .split(/\s+/)
          .filter(id => id !== errorId);
      await expect
        .poll(withoutErrorElement)
        .toEqual([description.element().id, errors.element().id]);
      await expect
        .poll(() =>
          describedBy()
            .split(/\s+/)
            .filter(id => id === errorId)
        )
        .toHaveLength(1);
    });
  });

  describe('contract seam 2: readonly click guard', () => {
    it('keeps the checked item and the value unchanged when a readonly group is clicked', async () => {
      const { locator, readonly, value } = await mountRadioGroup();
      const group = locator.getByRole('radiogroup');
      const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });
      const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });

      readonly.set(true);
      await expect.element(group).toHaveAttribute('readonly');
      await expect.element(group).toHaveAttribute('aria-readonly', 'true');

      (secondItem.element() as HTMLElement).click();

      await expect.element(secondItem).toHaveAttribute('aria-checked', 'false');
      await expect.element(firstItem).toHaveAttribute('aria-checked', 'false');
      await expect.poll(() => value()).toBeNull();

      readonly.set(false);
      await expect.element(group).not.toHaveAttribute('readonly');

      (secondItem.element() as HTMLElement).click();

      await expect.element(secondItem).toHaveAttribute('aria-checked', 'true');
      await expect.poll(() => value()).toBe('option2');
    });
  });

  describe('contract seam 4: readonly ignored-arrow focus movement', () => {
    it('moves focus with ArrowRight and ArrowLeft while the vertical roving group ignores them', async () => {
      const { locator, readonly, value } = await mountDisabledSiblingGroup();
      const group = locator.getByRole('radiogroup');
      const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });
      const thirdItem = locator.getByRole('radio', { name: 'Opzione 3' });

      readonly.set(true);
      await expect.element(group).toHaveAttribute('readonly');
      await expect.element(group).toHaveAttribute('aria-readonly', 'true');

      await userEvent.tab();
      await expect.element(firstItem).toHaveFocus();

      await userEvent.keyboard('[ArrowRight]');

      await expect.element(thirdItem).toHaveFocus();
      await expect.element(thirdItem).toHaveAttribute('aria-checked', 'false');
      await expect.element(firstItem).toHaveAttribute('aria-checked', 'false');
      await expect.poll(() => value()).toBeNull();

      await userEvent.keyboard('[ArrowLeft]');

      await expect.element(firstItem).toHaveFocus();
      await expect.poll(() => value()).toBeNull();
    });

    it('moves focus with ArrowDown and ArrowUp while the horizontal roving group ignores them', async () => {
      const { locator, readonly, value } = await mountDisabledSiblingGroup('horizontal');
      const group = locator.getByRole('radiogroup');
      const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });
      const thirdItem = locator.getByRole('radio', { name: 'Opzione 3' });

      readonly.set(true);
      await expect.element(group).toHaveAttribute('readonly');

      await userEvent.tab();
      await expect.element(firstItem).toHaveFocus();

      await userEvent.keyboard('[ArrowDown]');

      await expect.element(thirdItem).toHaveFocus();
      await expect.element(thirdItem).toHaveAttribute('aria-checked', 'false');
      await expect.poll(() => value()).toBeNull();

      await userEvent.keyboard('[ArrowUp]');

      await expect.element(firstItem).toHaveFocus();
      await expect.element(firstItem).toHaveAttribute('aria-checked', 'false');
      await expect.poll(() => value()).toBeNull();
    });
  });

  describe('contract seam 5: capture guards return early when not readonly', () => {
    it('keeps primitive focus, keydown and click behaviour untouched', async () => {
      const { locator, value } = await mountRadioGroup();
      const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });
      const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });

      await userEvent.tab();
      await expect.element(firstItem).toHaveAttribute('aria-checked', 'true');
      await expect.element(firstItem).toHaveFocus();

      await userEvent.keyboard('[ArrowRight]');

      await expect.element(firstItem).toHaveFocus();

      await secondItem.click();

      await expect.element(secondItem).toHaveAttribute('aria-checked', 'true');
      await expect.element(firstItem).toHaveAttribute('aria-checked', 'false');
      await expect.poll(() => value()).toBe('option2');
    });
  });

  describe('contract seam 6: host attributes re-applied after NgpFormControl', () => {
    it('re-applies and clears data-invalid and aria-invalid on every invalid change', async () => {
      const { locator, hasError } = await mountRadioFieldFormHost();
      const group = locator.getByRole('radiogroup');
      await expect.element(group).not.toHaveAttribute('data-invalid');

      hasError.set(true);

      await expect.element(group).toHaveAttribute('data-invalid');
      await expect.element(group).toHaveAttribute('aria-invalid', 'true');

      hasError.set(false);

      await expect.element(group).not.toHaveAttribute('data-invalid');
      await expect.element(group).not.toHaveAttribute('aria-invalid', 'true');

      hasError.set(true);

      await expect.element(group).toHaveAttribute('data-invalid');
      await expect.element(group).toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('contract seam 7: aria-describedby reconciliation', () => {
    it('keeps the field description id exactly once when the description appears and disappears', async () => {
      const description = signal('Scegli tra le opzioni');
      const { locator } = await render(DescriptionChangeHost, { inputs: { description } });
      const group = locator.getByRole('radiogroup');
      const descriptionElement = locator.getByTestId('form-item-description');
      const describedBy = () => group.element().getAttribute('aria-describedby') ?? '';

      await expect.element(descriptionElement).toBeInTheDocument();
      const descriptionId = descriptionElement.element().id;
      await expect.poll(describedBy).toContain(descriptionId);

      description.set('');

      await expect.element(locator.getByTestId('form-item-description')).not.toBeInTheDocument();
      await expect.element(group).not.toHaveAttribute('aria-describedby');

      description.set('Scegli tra le opzioni');

      await expect.element(locator.getByTestId('form-item-description')).toBeInTheDocument();
      await expect.element(group).toHaveAttribute('aria-describedby', descriptionId);
    });

    // Expected failure (ADR-0005 escalation): ng-primitives NgpError stale aria-describedby idref — errors destroyed in the same flush as the validity change; fix belongs upstream per ADR-0001, escalated to an upstream ng-primitives issue.
    it.fails('removes the errors container id from aria-describedby when the errors disappear', async () => {
      const { locator, hasError } = await mountRadioFieldFormHost();
      const group = locator.getByRole('radiogroup');
      const description = locator.getByTestId('form-item-description');
      hasError.set(true);

      await locator.getByRole('radio', { name: 'Opzione 1' }).click();
      await locator.getByTestId('outside').click();

      const errors = locator.getByTestId('form-item-errors');
      await expect.element(errors).toBeInTheDocument();
      const errorsId = errors.element().id;
      await expect
        .poll(() => group.element().getAttribute('aria-describedby') ?? '')
        .toContain(errorsId);

      hasError.set(false);

      await expect.element(errors).not.toBeInTheDocument();
      await expect
        .poll(() => group.element().getAttribute('aria-describedby') ?? '')
        .toBe(description.element().id);
    });
  });

  describe('contract seam 11: readonly alias reaches the component and the guard', () => {
    it('writes the template [readonly] binding to both readonly inputs', async () => {
      const { readonly, group, guard } = await mountRadioGroup();

      readonly.set(true);

      await expect.poll(() => group().readonly()).toBe(true);
      await expect.poll(() => guard()?.readonly()).toBe(true);

      readonly.set(false);

      await expect.poll(() => group().readonly()).toBe(false);
      await expect.poll(() => guard()?.readonly()).toBe(false);
    });

    it('writes Signal Forms setInputOnDirectives readonly to both readonly inputs', async () => {
      const { host, isReadonly } = await mountRadioFieldFormHost();

      await expect.poll(() => host.radioGroup().readonly()).toBe(false);
      await expect.poll(() => host.guard()?.readonly()).toBe(false);

      isReadonly.set(true);

      await expect.poll(() => host.radioGroup().readonly()).toBe(true);
      await expect.poll(() => host.guard()?.readonly()).toBe(true);
    });
  });

  describe('contract seam 12: readonly focus ring wraps and skips disabled items', () => {
    it('moves readonly focus across every projected item and wraps at the end', async () => {
      const { locator, readonly, value } = await mountRadioGroup();
      const group = locator.getByRole('radiogroup');
      const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });
      const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });
      const thirdItem = locator.getByRole('radio', { name: 'Opzione 3' });

      readonly.set(true);
      await expect.element(group).toHaveAttribute('readonly');

      await userEvent.tab();
      await expect.element(firstItem).toHaveFocus();

      await userEvent.keyboard('[ArrowRight]');
      await expect.element(secondItem).toHaveFocus();

      await userEvent.keyboard('[ArrowRight]');
      await expect.element(thirdItem).toHaveFocus();

      await userEvent.keyboard('[ArrowRight]');
      await expect.element(firstItem).toHaveFocus();

      await expect.poll(() => value()).toBeNull();
      expect(checkedItems(locator.getByRole('radio').elements())).toHaveLength(0);
    });

    it('wraps readonly focus across the ring and skips aria-disabled items', async () => {
      const { locator, readonly, value } = await mountDisabledSiblingGroup();
      const group = locator.getByRole('radiogroup');
      const firstItem = locator.getByRole('radio', { name: 'Opzione 1' });
      const secondItem = locator.getByRole('radio', { name: 'Opzione 2' });
      const thirdItem = locator.getByRole('radio', { name: 'Opzione 3' });

      readonly.set(true);
      await expect.element(group).toHaveAttribute('readonly');
      await expect.element(secondItem).toHaveAttribute('aria-disabled', 'true');

      await userEvent.tab();
      await expect.element(firstItem).toHaveFocus();

      await userEvent.keyboard('[ArrowRight]');
      await expect.element(thirdItem).toHaveFocus();

      await userEvent.keyboard('[ArrowRight]');
      await expect.element(firstItem).toHaveFocus();

      await userEvent.keyboard('[ArrowLeft]');
      await expect.element(thirdItem).toHaveFocus();

      await userEvent.keyboard('[ArrowLeft]');
      await expect.element(firstItem).toHaveFocus();

      await expect.poll(() => value()).toBeNull();
      expect(checkedItems(locator.getByRole('radio').elements())).toHaveLength(0);
    });
  });
});
