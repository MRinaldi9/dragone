import { Directive, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, userEvent } from 'storybook/test';

import { FormItem } from '@dragone/ui/form-item';

import preview from '../../../../../.storybook/preview';
import { RadioGroup } from './radio-group/radio-group';
import { RadioItem } from './radio-item/radio-item';

@Directive({
  selector: '[drgnRadioStoryForm]',
  exportAs: 'radioForm'
})
class RadioStoryForm {
  readonly choice = form(signal({ choice: 'option1' })).choice;
}

type RadioProps = RadioGroup<string> & {
  darkMode?: boolean;
  value: string;
  disabled: boolean;
  valueChange: (value: string) => void;
  orientation: 'horizontal' | 'vertical';
};

const meta = preview.type<{ args: Partial<Omit<RadioProps, keyof RadioGroup<string>>> }>().meta({
  title: 'Dragone/UI/Radio',
  component: RadioGroup,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports: [RadioItem] })],
  argTypes: {
    value: {
      control: 'inline-radio',
      options: ['option1', 'option2', 'option3'],
      description: 'Valore selezionato del gruppo'
    },
    disabled: {
      control: 'boolean',
      description: 'Disabilita tutti i radio button del gruppo'
    },
    valueChange: {
      type: 'function',
      control: false,
      description: 'Evento emesso quando il valore cambia'
    },
    orientation: {
      type: 'string',
      control: { type: 'select' },
      options: ['horizontal', 'vertical'],
      table: { defaultValue: { summary: 'horizontal' } }
    },
    touch: {
      type: 'function',
      control: false,
      description: 'Evento emesso quando il gruppo perde il focus'
    },
    readonly: {
      control: 'boolean',
      description: 'Rende il gruppo di sola lettura, non interagibile',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' }
      }
    },
    hidden: {
      control: 'boolean',
      description: 'Nasconde il gruppo quando impostato a true',
      table: {
        type: { summary: 'boolean' },
        defaultValue: { summary: 'false' }
      }
    }
  }
});

export const Default = meta.story({
  render: args => ({
    props: args,
    template: `
      <drgn-radio-group ${argsToTemplate(args, { exclude: ['darkMode'] })}>
        <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
        <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
        <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
      </drgn-radio-group>
    `
  }),
  args: {
    disabled: false,
    orientation: 'vertical',
    touch: fn()
  }
});

export const Preselected = meta.story({
  render: args => ({
    props: args,
    template: `
      <drgn-radio-group ${argsToTemplate(args, { exclude: ['darkMode'] })}>
        <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
        <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
        <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
      </drgn-radio-group>
    `
  }),
  args: {
    value: 'option2',
    disabled: false
  }
});

export const Disabled = meta.story({
  render: args => ({
    props: args,
    template: `
      <drgn-radio-group ${argsToTemplate(args, { exclude: ['darkMode'] })}>
        <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
        <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
        <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
      </drgn-radio-group>
    `
  }),
  args: {
    value: 'option1',
    disabled: true
  }
});

export const IndividualDisabled = meta.story({
  render: args => ({
    props: args,
    template: `
      <drgn-radio-group ${argsToTemplate(args, { exclude: ['darkMode'] })}>
        <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
        <drgn-radio-item value="option2" [disabled]="true">Opzione 2 (disabilitata)</drgn-radio-item>
        <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
      </drgn-radio-group>
    `
  }),
  args: {
    value: '',
    disabled: false
  }
});

/**
 * Gruppo radio in sola lettura: la selezione resta bloccata, la navigazione con le frecce continua
 * a muovere il focus e lo stato readonly è esposto sul gruppo e sugli elementi.
 */
export const Readonly = meta.story({
  render: args => ({
    props: args,
    template: `
      <drgn-radio-group ${argsToTemplate(args, { exclude: ['darkMode'] })}>
        <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
        <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
        <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
      </drgn-radio-group>
    `
  }),
  args: {
    value: 'option1',
    readonly: true,
    orientation: 'vertical',
    disabled: false,
    touch: fn()
  },
  play: async ({ canvas, userEvent }) => {
    const group = canvas.getByRole('radiogroup');
    await expect(group).toHaveAttribute('readonly');
    await expect(group).toHaveAttribute('aria-readonly', 'true');
    await expect(group).toHaveAttribute('aria-orientation', 'vertical');

    const firstItem = canvas.getByRole('radio', { name: 'Opzione 1' });
    const secondItem = canvas.getByRole('radio', { name: 'Opzione 2' });
    await expect(firstItem).toHaveAttribute('readonly');
    await expect(firstItem).toHaveAttribute('aria-checked', 'true');
    await expect(secondItem).toHaveAttribute('aria-checked', 'false');

    await userEvent.tab();
    await expect(firstItem).toHaveFocus();

    await userEvent.keyboard(' ');
    await expect(firstItem).toHaveAttribute('aria-checked', 'true');
    await expect(secondItem).toHaveAttribute('aria-checked', 'false');

    await userEvent.keyboard('[ArrowRight]');
    await expect(secondItem).toHaveFocus();
    await expect(secondItem).toHaveAttribute('aria-checked', 'false');
    await expect(firstItem).toHaveAttribute('aria-checked', 'true');
  }
});

export const WithLongLabels = meta.story({
  render: args => ({
    props: args,
    template: `
      <drgn-radio-group ${argsToTemplate(args, { exclude: ['darkMode'] })}>
        <drgn-radio-item value="option1">
          Questa è un'opzione con un'etichetta molto lunga che potrebbe andare su più righe
        </drgn-radio-item>
        <drgn-radio-item value="option2">
          Un'altra opzione con testo lungo per verificare il comportamento del layout
        </drgn-radio-item>
        <drgn-radio-item value="option3">Opzione breve</drgn-radio-item>
      </drgn-radio-group>
    `
  }),
  args: {
    value: '',
    disabled: false
  }
});

/**
 * Gruppo radio dentro un drgn-form-item: la label e la descrizione guidano i nomi accessibili e il
 * valore resta sincronizzato col form.
 */
export const WithField = meta.story({
  decorators: [moduleMetadata({ imports: [FormItem, FormField, RadioStoryForm] })],
  render: () => ({
    template: `
      <drgn-form-item
        #radioForm="radioForm"
        drgnRadioStoryForm
        label="Opzione"
        description="Scegli tra le opzioni"
      >
        <drgn-radio-group [formField]="radioForm.choice">
          <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
          <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
          <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
        </drgn-radio-group>
      </drgn-form-item>
      <span data-testid="form-value">{{ radioForm.choice().value() }}</span>
    `
  }),
  play: async ({ canvas }) => {
    const group = canvas.getByRole('radiogroup');
    await expect(group).toBeInTheDocument();

    const label = canvas.getByText('Opzione');
    expect((group.getAttribute('aria-labelledby') ?? '').split(' ')).toContain(label.id);
    const description = canvas.getByText('Scegli tra le opzioni');
    expect((group.getAttribute('aria-describedby') ?? '').split(' ')).toContain(description.id);

    const firstItem = canvas.getByRole('radio', { name: 'Opzione 1' });
    await expect(firstItem).toHaveAttribute('aria-checked', 'true');

    await userEvent.click(canvas.getByRole('radio', { name: 'Opzione 2' }));

    await expect(canvas.getByRole('radio', { name: 'Opzione 2' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    await expect(canvas.getByTestId('form-value')).toHaveTextContent('option2');
  }
});
