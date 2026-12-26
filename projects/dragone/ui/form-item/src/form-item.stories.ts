import { Component, input, resource, signal } from '@angular/core';
import {
  disabled as disabledRule,
  form,
  FormField as FormSignal,
  minLength,
  readonly as readonlyRule,
  required,
  validateAsync
} from '@angular/forms/signals';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';

import { Checkbox } from '@dragone/ui/checkbox';
import { DatePicker, provideDragoneDatePickerConfig } from '@dragone/ui/date-picker';
import { InputText } from '@dragone/ui/input';
import { RadioGroup, RadioItem } from '@dragone/ui/radio';
import { Select } from '@dragone/ui/select';

import preview from '../../../../../.storybook/preview';
import { FormItemErrorTemplate } from './error/form-item-error-template';
import { FormItem, type FormItemErrorVisibility } from './form-item';

@Component({
  selector: 'drgn-form-item-story',
  imports: [FormItem, FormSignal, InputText],
  template: `
    <drgn-form-item
      [label]="label()"
      [description]="description()"
      [inline]="inline()"
      [errorVisibility]="errorVisibility()"
    >
      <input data-testid="story-input" drgnInputText [formField]="form.name" />
    </drgn-form-item>
  `
})
class FormItemStory {
  readonly label = input('Nome');
  readonly description = input('');
  readonly inline = input(false);
  readonly errorVisibility = input<FormItemErrorVisibility>('touched');
  readonly required = input(true);
  readonly disabled = input(false);
  readonly isReadonly = input(false);
  readonly form = form(signal({ name: '' }), schema => {
    required(schema.name, { when: () => this.required(), message: 'Campo obbligatorio' });
    minLength(schema.name, 5, { message: 'Inserisci almeno 5 caratteri' });
    disabledRule(schema.name, { when: () => this.disabled() });
    readonlyRule(schema.name, { when: () => this.isReadonly() });
  });
}

@Component({
  selector: 'drgn-form-item-custom-error-story',
  imports: [FormItem, FormItemErrorTemplate, FormSignal, InputText],
  template: `
    <drgn-form-item
      [label]="label()"
      [description]="description()"
      [inline]="inline()"
      [errorVisibility]="errorVisibility()"
    >
      <input data-testid="story-input" drgnInputText [formField]="form.name" />
      <ng-template drgnTemplate="formItemError" let-error>
        <strong>{{ error.kind }}</strong>: {{ error.message }}
      </ng-template>
    </drgn-form-item>
  `
})
class FormItemCustomErrorStory {
  readonly label = input('Nome');
  readonly description = input('');
  readonly inline = input(false);
  readonly errorVisibility = input<FormItemErrorVisibility>('touched');
  readonly required = input(true);
  readonly disabled = input(false);
  readonly isReadonly = input(false);
  readonly form = form(signal({ name: '' }), schema => {
    required(schema.name, { when: () => this.required(), message: 'Campo obbligatorio' });
    disabledRule(schema.name, { when: () => this.disabled() });
    readonlyRule(schema.name, { when: () => this.isReadonly() });
  });
}

@Component({
  selector: 'drgn-form-item-pending-story',
  imports: [FormItem, FormSignal, InputText],
  template: `
    <drgn-form-item
      data-testid="story-form-item"
      [label]="label()"
      [description]="description()"
      [inline]="inline()"
      [errorVisibility]="errorVisibility()"
    >
      <input data-testid="story-input" drgnInputText [formField]="form.code" />
    </drgn-form-item>
  `
})
class FormItemPendingStory {
  readonly label = input('Verifica server');
  readonly description = input('');
  readonly inline = input(false);
  readonly errorVisibility = input<FormItemErrorVisibility>('touched');
  readonly form = form(signal({ code: 'bozza' }), schema => {
    validateAsync(schema.code, {
      params: context => context.value(),
      factory: params => resource({ params, loader: () => new Promise<null>(() => undefined) }),
      onSuccess: () => null,
      onError: () => null
    });
  });
}

@Component({
  selector: 'drgn-form-item-select-story',
  imports: [FormItem, FormSignal, Select],
  template: `
    <drgn-form-item
      data-testid="story-form-item"
      [label]="label()"
      [description]="description()"
      [inline]="inline()"
      [errorVisibility]="errorVisibility()"
    >
      <drgn-select
        data-testid="story-select"
        optionLabel="label"
        placeholder="Seleziona una città"
        [formField]="form.city"
        [options]="cities"
      />
    </drgn-form-item>
  `
})
class FormItemSelectStory {
  readonly label = input('Citta');
  readonly description = input('Scegli una citta');
  readonly inline = input(false);
  readonly errorVisibility = input<FormItemErrorVisibility>('touched');
  readonly required = input(true);
  readonly disabled = input(false);
  readonly isReadonly = input(false);
  readonly cities = [
    { label: 'Roma', value: 'roma' },
    { label: 'Milano', value: 'milano' },
    { label: 'Torino', value: 'torino' }
  ];
  readonly form = form(
    signal<{ city: { label: string; value: string } | null }>({
      city: '' as unknown as null
    }),
    schema => {
      required(schema.city, { when: () => this.required(), message: 'Campo obbligatorio' });
      disabledRule(schema.city, { when: () => this.disabled() });
      readonlyRule(schema.city, { when: () => this.isReadonly() });
    }
  );
}

@Component({
  selector: 'drgn-form-item-checkbox-story',
  imports: [Checkbox, FormItem, FormSignal],
  template: `
    <drgn-form-item
      data-testid="story-form-item"
      [label]="label()"
      [description]="description()"
      [inline]="inline()"
      [errorVisibility]="errorVisibility()"
    >
      <drgn-checkbox [formField]="form.accepted" />
    </drgn-form-item>
  `
})
class FormItemCheckboxStory {
  readonly label = input('Accetta');
  readonly description = input('Leggi le condizioni');
  readonly inline = input(false);
  readonly errorVisibility = input<FormItemErrorVisibility>('touched');
  readonly required = input(true);
  readonly disabled = input(false);
  readonly isReadonly = input(false);
  readonly form = form(signal({ accepted: false }), schema => {
    required(schema.accepted, { when: () => this.required(), message: 'Campo obbligatorio' });
    disabledRule(schema.accepted, { when: () => this.disabled() });
    readonlyRule(schema.accepted, { when: () => this.isReadonly() });
  });
}

@Component({
  selector: 'drgn-form-item-radio-group-story',
  imports: [FormItem, FormSignal, RadioGroup, RadioItem],
  template: `
    <drgn-form-item
      data-testid="story-form-item"
      [label]="label()"
      [description]="description()"
      [inline]="inline()"
      [errorVisibility]="errorVisibility()"
    >
      <drgn-radio-group [formField]="form.choice">
        <drgn-radio-item value="option1">Opzione 1</drgn-radio-item>
        <drgn-radio-item value="option2">Opzione 2</drgn-radio-item>
        <drgn-radio-item value="option3">Opzione 3</drgn-radio-item>
      </drgn-radio-group>
    </drgn-form-item>
  `
})
class FormItemRadioGroupStory {
  readonly label = input('Preferenza');
  readonly description = input("Scegli un'opzione");
  readonly inline = input(false);
  readonly errorVisibility = input<FormItemErrorVisibility>('touched');
  readonly required = input(true);
  readonly disabled = input(false);
  readonly isReadonly = input(false);
  readonly form = form(signal({ choice: '' }), schema => {
    required(schema.choice, { when: () => this.required(), message: 'Campo obbligatorio' });
    disabledRule(schema.choice, { when: () => this.disabled() });
    readonlyRule(schema.choice, { when: () => this.isReadonly() });
  });
}

@Component({
  selector: 'drgn-form-item-date-picker-story',
  imports: [DatePicker, FormItem, FormSignal],
  template: `
    <drgn-form-item
      data-testid="story-form-item"
      [label]="label()"
      [description]="description()"
      [inline]="inline()"
      [errorVisibility]="errorVisibility()"
    >
      <drgn-date-picker [formField]="form.date" />
    </drgn-form-item>
  `
})
class FormItemDatePickerStory {
  readonly label = input('Data');
  readonly description = input('Scegli una data');
  readonly inline = input(false);
  readonly errorVisibility = input<FormItemErrorVisibility>('touched');
  readonly required = input(true);
  readonly disabled = input(false);
  readonly isReadonly = input(false);
  readonly form = form(signal<{ date: Date }>({ date: undefined as unknown as Date }), schema => {
    required(schema.date, { when: () => this.required(), message: 'Campo obbligatorio' });
    disabledRule(schema.date, { when: () => this.disabled() });
    readonlyRule(schema.date, { when: () => this.isReadonly() });
  });
}

const meta = preview.type<{ args: { darkMode?: boolean } }>().meta({
  title: 'Dragone/UI/FormItem',
  component: FormItemStory,
  tags: ['autodocs'],
  argTypes: {
    darkMode: { control: false },
    label: { control: 'text', description: 'Plain-text label rendered above the control.' },
    description: { control: 'text', description: 'Helper text rendered below the control.' },
    inline: {
      control: 'boolean',
      description: 'Render label, control and description on a single row.'
    },
    errorVisibility: {
      control: 'select',
      options: ['touched', 'dirty', 'always'],
      description: 'Form item state that gates the rendering of validation errors.'
    },
    required: { control: 'boolean', description: 'Whether the field is required.' },
    disabled: { control: 'boolean', description: 'Whether the field is disabled.' },
    isReadonly: { control: 'boolean', description: 'Whether the field is read-only.' }
  },
  args: {
    label: 'Nome',
    description: '',
    inline: false,
    errorVisibility: 'touched',
    required: true,
    disabled: false,
    isReadonly: false
  },
  render: args => ({
    props: args,
    template: `<drgn-form-item-story ${argsToTemplate(args, { exclude: ['darkMode'] })} />`
  })
});

/** Form item with the default vertical layout and touched-gated validation errors. */
export const Default = meta.story({
  play: async ({ canvas }) => {
    const control = canvas.getByRole('textbox');

    const id = control.getAttribute('id') ?? '';
    expect(id).not.toBe('');
    expect(id.trim().split(/\s+/)).toHaveLength(1);
    expect(control.classList.contains('drgn-label-md-400')).toBe(true);
    await expect(control).toHaveAttribute('aria-required', 'true');

    await userEvent.click(control);
    await userEvent.keyboard('{Tab}');

    await expect(canvas.getByRole('alert')).toHaveTextContent('Campo obbligatorio');
    await expect(control).toHaveAttribute('aria-invalid', 'true');

    await userEvent.click(control);
    await userEvent.type(control, 'Nome valido');

    await expect(control).not.toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByRole('alert')).not.toBeInTheDocument();
  }
});

/** Vertical layout: label, control and description stacked in a column. */
export const Vertical = meta.story({
  args: { inline: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Nome')).toBeVisible();
    await expect(canvas.getByRole('textbox')).toBeVisible();
  }
});

/** Form item with helper text rendered below the control. */
export const WithDescription = meta.story({
  args: { description: 'Scegli un nome di almeno 5 caratteri' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Scegli un nome di almeno 5 caratteri')).toBeVisible();
  }
});

/** Form item that reveals validation errors without waiting for interaction. */
export const WithErrors = meta.story({
  args: { errorVisibility: 'always' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent('Campo obbligatorio');
  }
});

/** Inline horizontal form item with description and always-visible errors, for accessibility review. */
export const InlineWithErrors = meta.story({
  args: {
    inline: true,
    errorVisibility: 'always',
    description: 'Il nome deve contenere almeno 5 caratteri'
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Nome' })).toBeVisible();
    await expect(canvas.getByText('Il nome deve contenere almeno 5 caratteri')).toBeVisible();
    await expect(canvas.getByRole('alert')).toHaveTextContent('Campo obbligatorio');
  }
});

/** Form item whose errors render through a projected custom template. */
export const CustomErrorTemplate = meta.story({
  decorators: [
    moduleMetadata({
      imports: [FormItemCustomErrorStory, FormItem, FormItemErrorTemplate, FormSignal]
    })
  ],
  args: { label: 'Nome' },
  argTypes: { darkMode: { control: false } },
  render: args => ({
    props: args,
    template: `<drgn-form-item-custom-error-story ${argsToTemplate(args, { exclude: ['darkMode'] })} />`
  }),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('textbox'));
    await userEvent.keyboard('{Tab}');

    await expect(canvas.getByRole('alert')).toHaveTextContent(/required/);
  }
});

/** Form item whose control is disabled through the form state. */
export const Disabled = meta.story({
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toBeDisabled();
  }
});

/** Form item whose control is read-only through the form state. */
export const Readonly = meta.story({
  args: { isReadonly: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox')).toHaveAttribute('readonly');
  }
});

/** Form item waiting on a server-side check that has not answered yet. */
export const Pending = meta.story({
  decorators: [moduleMetadata({ imports: [FormItemPendingStory, FormItem, FormSignal] })],
  args: { label: 'Verifica server' },
  argTypes: {
    darkMode: { control: false },
    required: { control: false },
    disabled: { control: false },
    isReadonly: { control: false }
  },
  render: args => ({
    props: args,
    template: `<drgn-form-item-pending-story ${argsToTemplate(args, { exclude: ['darkMode', 'required', 'disabled', 'isReadonly'] })} />`
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId('story-form-item')).toHaveAttribute('data-pending');
    await expect(canvas.getByRole('textbox')).toBeVisible();
  }
});

/** Form item wrapping a Select bound to a required form field. */
export const WithSelect = meta.story({
  decorators: [moduleMetadata({ imports: [FormItemSelectStory, FormItem, FormSignal, Select] })],
  args: { label: 'Citta', description: 'Scegli una citta' },
  argTypes: { darkMode: { control: false } },
  render: args => ({
    props: args,
    template: `<drgn-form-item-select-story ${argsToTemplate(args, { exclude: ['darkMode'] })} />`
  }),
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole('combobox', { name: 'Citta' });
    await expect(trigger).toBeVisible();

    await userEvent.click(trigger);

    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole('option', { name: 'Milano' }));

    await expect(canvas.getByText('Milano')).toBeInTheDocument();
  }
});

/** Form item wrapping a Checkbox bound to a required form field. */
export const WithCheckbox = meta.story({
  decorators: [
    moduleMetadata({ imports: [FormItemCheckboxStory, Checkbox, FormItem, FormSignal] })
  ],
  args: { label: 'Accetta', description: 'Leggi le condizioni' },
  argTypes: { darkMode: { control: false } },
  render: args => ({
    props: args,
    template: `<drgn-form-item-checkbox-story ${argsToTemplate(args, { exclude: ['darkMode'] })} />`
  }),
  play: async ({ canvas }) => {
    const checkbox = canvas.getByRole('checkbox', { name: 'Accetta' });
    await expect(checkbox).toBeVisible();

    await userEvent.click(checkbox);

    await expect(canvas.getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
  }
});

/** Form item wrapping a RadioGroup whose items stay bound to the form field. */
export const WithRadioGroup = meta.story({
  decorators: [
    moduleMetadata({
      imports: [FormItemRadioGroupStory, FormItem, FormSignal, RadioGroup, RadioItem]
    })
  ],
  args: { label: 'Preferenza', description: "Scegli un'opzione" },
  argTypes: { darkMode: { control: false } },
  render: args => ({
    props: args,
    template: `<drgn-form-item-radio-group-story ${argsToTemplate(args, { exclude: ['darkMode'] })} />`
  }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radiogroup', { name: 'Preferenza' })).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('radio', { name: 'Opzione 2' }));

    await expect(canvas.getByRole('radio', { name: 'Opzione 2' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
  }
});

/** Form item wrapping a DatePicker whose typed value syncs with the form field. */
export const WithDatePicker = meta.story({
  decorators: [
    moduleMetadata({
      imports: [FormItemDatePickerStory, DatePicker, FormItem, FormSignal],
      providers: [provideDragoneDatePickerConfig()]
    })
  ],
  args: { label: 'Data', description: 'Scegli una data' },
  argTypes: { darkMode: { control: false } },
  render: args => ({
    props: args,
    template: `<drgn-form-item-date-picker-story ${argsToTemplate(args, { exclude: ['darkMode'] })} />`
  }),
  play: async ({ canvas }) => {
    const input = canvas.getByRole('combobox', { name: 'Data' });
    await expect(input).toBeInTheDocument();

    await userEvent.clear(input);
    await userEvent.type(input, '20/03/2026');

    await expect(input).toHaveValue('20/03/2026');
  }
});
