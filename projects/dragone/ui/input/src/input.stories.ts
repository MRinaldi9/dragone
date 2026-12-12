import { argsToTemplate } from '@storybook/angular-vite';

import preview from '../../../../../.storybook/preview';
import { InputText } from './input-text/input-text';

interface InputArgs {
  type?: string;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  value?: string;
  invalid?: boolean;
}

const meta = preview.type<{ args: InputArgs }>().meta({
  title: 'Dragone/UI/Input',
  component: InputText,
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'tel', 'url', 'number'],
      description: 'Tipo di input HTML'
    },
    placeholder: {
      control: 'text',
      description: 'Testo placeholder'
    },
    disabled: {
      control: 'boolean',
      description: 'Stato disabilitato'
    },
    readOnly: {
      control: 'boolean',
      description: 'Stato readonly'
    },
    required: {
      control: 'boolean',
      description: 'Campo obbligatorio'
    },
    value: {
      control: 'text',
      description: "Valore dell'input"
    }
  }
});

export const Default = meta.story({
  args: {
    placeholder: 'Inserisci il testo...'
  },
  render: args => ({
    props: args,
    template: `
      <input drgnInputText ${argsToTemplate(args)}/>
    `
  })
});
