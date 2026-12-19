import { Component, input, output, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';
import { page } from 'vitest/browser';

import { Select } from './select';

interface TestOption {
  label: string;
  value: string;
}

const objectOptions: TestOption[] = [
  { label: 'Opzione A', value: 'a' },
  { label: 'Opzione B', value: 'b' },
  { label: 'Opzione C', value: 'c' }
];

@Component({
  imports: [Select],
  template: `
    <drgn-select
      [options]="options()"
      [placeholder]="placeholder()"
      [optionLabel]="optionLabel()"
      [ariaLabel]="ariaLabel()"
      (valueChange)="valueChange.emit($event)"
    />
  `
})
class TestHostComponent {
  readonly options = input<TestOption[]>([]);
  readonly placeholder = input('');
  readonly optionLabel = input('');
  readonly ariaLabel = input('');
  readonly valueChange = output<unknown>();
}

@Component({
  imports: [Select],
  template: `<drgn-select [offset]="20" [options]="options()" />`
})
class OffsetCmp {
  readonly options = signal(['foo', 'bar']);
}

@Component({
  imports: [Select],
  template: `<drgn-select [value]="value()" [options]="options()" />`
})
class ValueCmp {
  readonly value = signal('bar');
  readonly options = signal(['foo', 'bar']);
}

describe(Select, () => {
  async function mountSelect() {
    const placeholder = signal('');
    const optionLabel = signal('');
    const ariaLabel = signal('');
    const options = signal<TestOption[]>(objectOptions);
    const valueChange = vi.fn<(value: unknown) => void>();

    const { locator } = await render(TestHostComponent, {
      inputs: { options, placeholder, optionLabel, ariaLabel },
      outputs: { valueChange }
    });

    return { locator, options, placeholder, optionLabel, ariaLabel, valueChange };
  }

  it('renders the select trigger', async () => {
    const { locator } = await mountSelect();

    await expect.element(locator.getByRole('combobox')).toBeVisible();
  });

  it('shows the placeholder when no value is set', async () => {
    const { locator, placeholder } = await mountSelect();

    placeholder.set('Scegli un valore');

    await expect.element(locator.getByTestId('placeholder')).toBeInTheDocument();
  });

  it('renders the mapped labels for object options when the panel opens', async () => {
    const { locator, optionLabel } = await mountSelect();

    optionLabel.set('label');
    await locator.getByRole('combobox').click();

    await expect.element(page.getByRole('option', { name: 'Opzione A' })).toBeInTheDocument();
    await expect.element(page.getByRole('option', { name: 'Opzione B' })).toBeInTheDocument();
    await expect.element(page.getByRole('option', { name: 'Opzione C' })).toBeInTheDocument();
  });

  it('sets aria-label when provided', async () => {
    const { locator, placeholder, ariaLabel } = await mountSelect();
    const combobox = locator.getByRole('combobox');

    placeholder.set('Scegli un valore');
    await expect.element(combobox).toHaveAttribute('aria-label', 'Scegli un valore');

    ariaLabel.set('Custom aria label');
    await expect.element(combobox).toHaveAttribute('aria-label', 'Custom aria label');
  });

  it('emits valueChange once per option selection', async () => {
    const { locator, optionLabel, valueChange } = await mountSelect();

    optionLabel.set('label');
    await locator.getByRole('combobox').click();
    await page.getByRole('option', { name: 'Opzione A' }).click();

    expect(valueChange).toHaveBeenCalledExactlyOnceWith({ label: 'Opzione A', value: 'a' });
  });

  it('announces the empty message when there are no options', async () => {
    const { locator, options } = await mountSelect();

    options.set([]);
    await locator.getByRole('combobox').click();

    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('Non ci sono elementi da visualizzare');
    await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
  });

  it('floats the panel 8px below the trigger per the Sirio spec', async () => {
    const { locator } = await mountSelect();
    const combobox = locator.getByRole('combobox');

    await combobox.click();

    const panel = page.getByRole('listbox').element().closest('drgn-dropdown') as HTMLElement;
    // The enter animation translates the panel while it plays, so wait for it to settle.
    await expect
      .poll(() => {
        const panelTop = panel.getBoundingClientRect().top;
        const triggerBottom = combobox.element().getBoundingClientRect().bottom;
        return panelTop - triggerBottom;
      })
      .toBeGreaterThanOrEqual(8);
  });

  it('lets the consumer override the panel offset', async () => {
    const { locator } = await render(OffsetCmp);
    const combobox = locator.getByRole('combobox');

    await combobox.click();

    const panel = page.getByRole('listbox').element().closest('drgn-dropdown') as HTMLElement;
    await expect
      .poll(() => {
        const panelTop = panel.getBoundingClientRect().top;
        const triggerBottom = combobox.element().getBoundingClientRect().bottom;
        return panelTop - triggerBottom;
      })
      .toBeGreaterThanOrEqual(20);
  });

  describe('form integration', () => {
    async function mountSelectForm(
      options: (TestOption | string)[],
      optionLabel?: string,
      optionValue?: string,
      multiple = false,
      compare = Object.is
    ) {
      @Component({
        imports: [FormField, Select],
        template: `
          <drgn-select
            [formField]="field"
            [options]="options()"
            [optionLabel]="optionLabel()"
            [optionValue]="optionValue()"
            [multiple]="multiple()"
            [compare]="compare()"
          />
          <span data-testid="form-value">{{ field().value() }}</span>
          <button data-testid="set-value" (click)="field().value.set('bar')">Bar</button>
        `
      })
      class FormCmp {
        readonly field = form(signal(''));
        readonly options = signal(options);
        readonly optionLabel = signal(optionLabel);
        readonly optionValue = signal(optionValue);
        readonly multiple = signal(multiple);
        readonly compare = signal(compare);
      }

      const { locator } = await render(FormCmp);

      return { locator, formValue: locator.getByTestId('form-value') };
    }

    it('updates the form field value on simple option select', async () => {
      const { locator, formValue } = await mountSelectForm(['foo', 'bar']);
      await expect.element(formValue).toHaveTextContent('');

      await locator.getByRole('combobox').click();
      await page.getByRole('option', { name: 'foo' }).click();

      await expect.element(formValue).toHaveTextContent('foo');
      await expect.element(locator.getByRole('combobox')).toMatchTextContent('foo');
    });

    it('updates the form field value on object option select', async () => {
      const { locator, formValue } = await mountSelectForm(objectOptions, 'label', 'value');
      await expect.element(formValue).toHaveTextContent('');

      await locator.getByRole('combobox').click();
      await page.getByRole('option', { name: 'Opzione A' }).click();

      await expect.element(formValue).toHaveTextContent('a');
      await expect.element(locator.getByRole('combobox')).toHaveTextContent('a');
    });

    it('maps output values for multiple object selection', async () => {
      const { locator, formValue } = await mountSelectForm(objectOptions, 'label', 'value', true);
      await expect.element(formValue).toHaveTextContent('');

      await locator.getByRole('combobox').click();
      await page.getByRole('option', { name: 'Opzione A' }).click();
      await page.getByRole('option', { name: 'Opzione B' }).click();

      await expect.element(formValue).toHaveTextContent('a,b');
      await expect.element(locator.getByRole('combobox')).toHaveTextContent('a,b');
    });

    it('updates the select display when the form field value is set programmatically', async () => {
      const { locator, formValue } = await mountSelectForm(['foo', 'bar']);

      await locator.getByTestId('set-value').click();

      await expect.element(formValue).toHaveTextContent('bar');
      await expect.element(locator.getByRole('combobox')).toMatchTextContent('bar');
    });

    it('forwards a direct [value] binding to the select display', async () => {
      const { locator } = await render(ValueCmp);

      await expect.element(locator.getByRole('combobox')).toMatchTextContent('bar');
    });

    it('selects the option matching via a custom compare function', async () => {
      const compareByValue = (first: TestOption | null, second: TestOption | null): boolean => {
        if (!first || !second) {
          return first === second;
        }
        return first.value === second.value;
      };

      const { locator, formValue } = await mountSelectForm(
        objectOptions,
        'label',
        'value',
        false,
        compareByValue
      );

      await locator.getByRole('combobox').click();
      await page.getByRole('option', { name: 'Opzione A' }).click();

      await expect.element(formValue).toHaveTextContent('a');
      await expect.element(locator.getByRole('combobox')).toHaveTextContent('a');
    });
  });
});
