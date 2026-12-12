import { argsToTemplate } from '@storybook/angular-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import preview from '../../../../../../.storybook/preview';
import { Simple } from './simple';

type PaginationStory = Simple & {
  page: number;
  pageCount: number;
  disabled: boolean;
  pageChange: (value: number) => void;
};

const meta = preview.type<{ args: Partial<Omit<PaginationStory, keyof Simple>> }>().meta({
  title: 'Dragone/UI/Pagination/Simple',
  component: Simple,
  tags: ['autodocs'],
  args: {
    page: 1,
    pageCount: 10,
    disabled: false,
    siblingCount: 2,
    showPages: true,
    showNav: true,
    pageChange: fn()
  },
  argTypes: {
    page: {
      type: 'number',
      description:
        'The current page, 1-based. Bind it two-way with [(page)] so the strip can navigate; a one-way [page] binding pins the page.',
      control: { type: 'number' }
    },
    pageCount: {
      type: 'number',
      description: 'How many pages the strip navigates.',
      control: { type: 'number' }
    },
    disabled: {
      type: 'boolean',
      description: 'Whether the whole strip is disabled.',
      control: { type: 'boolean' },
      table: { defaultValue: { summary: 'false' } }
    },
    siblingCount: {
      type: 'number',
      description:
        'Sizes the strip. The cell count stays constant, so the strip never changes width, and the current page sits in the middle of the page numbers.',
      control: { type: 'number' },
      table: { defaultValue: { summary: '2' } }
    },
    showPages: {
      type: 'boolean',
      description: 'Whether to render the numbered page buttons.',
      control: { type: 'boolean' },
      table: { defaultValue: { summary: 'true' } }
    },
    showNav: {
      type: 'boolean',
      description: 'Whether to render the previous/next buttons.',
      control: { type: 'boolean' },
      table: { defaultValue: { summary: 'true' } }
    },
    pageChange: {
      description: 'Emitted with the page the user picks.',
      action: 'pageChange',
      control: false
    }
  },
  render: args => ({
    props: args,
    // `page` is bound two-way on purpose: a one-way `[page]` binding pins the Primitive's
    // controlled state and the strip would emit without ever moving.
    template: `<drgn-pagination-simple [(page)]="page" ${argsToTemplate(args, { exclude: ['page'] })} />`
  })
});

export const Default = meta.story({
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Pagina 3' }));

    await expect(args.pageChange).toHaveBeenCalledWith(3);
    // The two-way binding moved the strip to the page the user picked.
    await expect(canvas.getByRole('button', { name: 'Pagina 3' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  }
});

export const ManyPages = meta.story({
  args: { page: 21, pageCount: 42 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Pagina 21' })).toHaveAttribute(
      'aria-current',
      'page'
    );
  }
});

export const NavOnly = meta.story({
  args: { page: 2, pageCount: 3, showPages: false }
});

export const PagesOnly = meta.story({
  args: { showNav: false }
});

export const Disabled = meta.story({
  args: { disabled: true }
});
