import { argsToTemplate } from '@storybook/angular-vite';
import { fn } from 'storybook/test';

import preview from '../../../../../.storybook/preview';
import { FileUpload } from './file-upload';

const meta = preview.meta({
  title: 'Dragone/UI/File Upload',
  component: FileUpload,
  tags: ['autodocs'],
  args: {
    name: 'allegati',
    disabled: false,
    multiple: false,
    dragDrop: true,
    fileTypes: [],
    hidden: false,
    touch: fn()
  },
  argTypes: {
    name: {
      control: { type: 'text' }
    },
    disabled: {
      control: { type: 'boolean' }
    },
    multiple: {
      control: { type: 'boolean' }
    },
    dragDrop: {
      control: { type: 'boolean' }
    },
    hidden: {
      control: { type: 'boolean' },
      description:
        'Settaggio per nascondere il componente. Se `true`, il componente sarà nascosto ma rimarrà accessibile agli screen reader.',
      table: {
        defaultValue: { summary: 'false' }
      }
    },
    fileTypes: {
      control: { type: 'object' },
      description: 'Lista di MIME type o estensioni consentite, ad esempio ["image/*", ".pdf"].'
    },
    touch: {
      action: 'touch',
      control: false
    }
  }
});

export const Default = meta.story({
  render: args => ({
    props: args,
    template: `
      <div style="max-width: 520px; width: 100%;">
        <drgn-file-upload ${argsToTemplate(args)}>
          Carica file
        </drgn-file-upload>
      </div>
    `
  })
});

export const Disabled = meta.story({
  args: {
    disabled: true
  },
  render: Default.input.render
});

export const MultipleFiles = meta.story({
  args: {
    multiple: true
  },
  render: Default.input.render
});

export const ImagesOnly = meta.story({
  args: {
    fileTypes: ['image/*']
  },
  render: Default.input.render
});

export const PdfOnly = meta.story({
  args: {
    fileTypes: ['.pdf']
  },
  render: Default.input.render
});
