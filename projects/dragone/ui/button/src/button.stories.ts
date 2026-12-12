import { NgIcon, provideIcons } from '@ng-icons/core';
import { faSolidArrowRight } from '@ng-icons/font-awesome/solid';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import preview from '../../../../../.storybook/preview';
import { Button } from './button';

type ButtonStory = Button & {
  darkMode: boolean;
  disabled: boolean;
  focusVisible: () => boolean;
  label: string;
  showLeadingIcon: boolean;
  showTrailingIcon: boolean;
  status: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
};

const meta = preview.type<{ args: Partial<Omit<ButtonStory, keyof Button>> }>().meta({
  title: 'Dragone/UI/Button',
  component: Button,
  tags: ['autodocs'],
  args: {
    focusVisible: fn(),
    label: 'Dragone',
    disabled: false,
    iconOnly: false,
    showLeadingIcon: false,
    showTrailingIcon: false,
    size: 'large',
    semantic: 'primary'
  },
  argTypes: {
    focusVisible: { type: 'function', control: false },
    label: { control: 'text' },
    showLeadingIcon: {
      control: 'boolean',
      if: { arg: 'iconOnly', truthy: false }
    },
    showTrailingIcon: {
      control: 'boolean',
      if: { arg: 'iconOnly', truthy: false }
    },
    size: {
      description: 'The size of the button',
      type: 'string',
      options: ['small', 'medium', 'large'],
      control: { type: 'select' },
      table: {
        defaultValue: { summary: 'large' }
      }
    },
    semantic: {
      description: 'The variant of the button',
      type: 'string',
      options: ['primary', 'secondary', 'tertiary', 'ghost'],
      control: { type: 'select' },
      table: {
        defaultValue: { summary: 'primary' }
      }
    },
    disabled: {
      description: 'Whether the button is disabled',
      type: 'boolean',
      control: { type: 'boolean' },
      table: {
        defaultValue: { summary: 'false' }
      }
    },
    status: {
      description: 'The status of the button',
      type: 'string',
      options: ['neutral', 'danger'],
      control: { type: 'select' }
    }
  },
  decorators: [
    moduleMetadata({
      providers: [provideIcons({ faSolidArrowRight })],
      imports: [NgIcon]
    })
  ],
  render: args => ({
    props: args,
    template: `
      <button drgnButton ${argsToTemplate(args, { exclude: ['darkMode', 'label', 'showLeadingIcon', 'showTrailingIcon'] })}>
        ${args.showLeadingIcon ? '<ng-icon slot="leading" name="fa-solid-arrow-right" size="1rem"></ng-icon>' : ''}
        ${args.label}
        ${args.showTrailingIcon ? '<ng-icon slot="trailing" name="fa-solid-arrow-right" size="1rem"></ng-icon>' : ''}
      </button>
      `
  })
});
const Template = meta.story({
  play: async ({ canvas, userEvent, canvasElement, args, step }) => {
    const button = canvas.getByRole<HTMLButtonElement>('button');
    await step('Click on button', async () => {
      await userEvent.click(button);
      await expect(args.focusVisible).not.toHaveBeenCalled();
    });

    await userEvent.click(canvasElement);

    await step('Focus visible on button', async () => {
      await userEvent.tab();
      await expect(button).toHaveFocus();
      await expect(args.focusVisible).toHaveBeenCalled();
    });
  }
});

export const Primary = Template.extend({
  args: {
    semantic: 'primary'
  }
});

export const Secondary = Template.extend({
  args: {
    semantic: 'secondary'
  }
});

export const Tertiary = Template.extend({
  args: {
    semantic: 'tertiary'
  }
});

export const WithTrailingIcon = Template.extend({
  args: {
    showTrailingIcon: true
  }
});

export const IconOnly = Template.extend({
  render: args => ({
    props: args,
    template: `
      <button drgnButton ${argsToTemplate(args, { exclude: ['darkMode', 'label', 'showLeadingIcon', 'showTrailingIcon'] })}>
        <ng-icon name="fa-solid-arrow-right" size="1rem"/>
      </button>
      `
  }),
  args: {
    label: '',
    iconOnly: true
  }
});
