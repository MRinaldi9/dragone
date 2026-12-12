import { argsToTemplate } from '@storybook/angular-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import preview from '../../../../../../.storybook/preview';
import { Full } from './full';

type PaginationFullStory = Full & {
  pageChange: (value: number) => void;
  pageSizeChange: (value: number) => void;
};

const meta = preview.type<{ args: Partial<Omit<PaginationFullStory, keyof Full>> }>().meta({
  title: 'Dragone/UI/Pagination/Full',
  component: Full,
  tags: ['autodocs'],
  args: {
    totalItems: 100,
    page: 1,
    pageSize: 10,
    pageSizeOptions: [10, 20, 30, 50, 100],
    disabled: false,
    showPageSize: true,
    showRange: true,
    showPageJumper: true,
    pageChange: fn(),
    pageSizeChange: fn()
  },
  argTypes: {
    totalItems: {
      type: 'number',
      description:
        'The total number of items spread across all pages. The page count, the range and the page jumper options derive from it.',
      control: { type: 'number' }
    },
    page: {
      type: 'number',
      description:
        'The current page, 1-based. Bind it two-way with [(page)] so the bar can navigate; a one-way [page] binding pins the page.',
      control: { type: 'number' }
    },
    pageSize: {
      type: 'number',
      description:
        'How many items a page holds. Bind it two-way with [(pageSize)] for the same reason as page.',
      control: { type: 'number' }
    },
    pageSizeOptions: {
      description: 'The page sizes offered by the "items per page" select.',
      control: { type: 'object' }
    },
    showPageSize: {
      type: 'boolean',
      description: 'Whether to render the "items per page" label and select.',
      control: { type: 'boolean' },
      table: { defaultValue: { summary: 'true' } }
    },
    showRange: {
      type: 'boolean',
      description: 'Whether to render the "1 - 10 di 100 Elementi" range summary.',
      control: { type: 'boolean' },
      table: { defaultValue: { summary: 'true' } }
    },
    showPageJumper: {
      type: 'boolean',
      description: 'Whether to render the page jumper select and the page count.',
      control: { type: 'boolean' },
      table: { defaultValue: { summary: 'true' } }
    },
    showNav: {
      type: 'boolean',
      description:
        'Whether to render the previous/next strip with its white cursor tile. The bar has no numbered page buttons: those belong to the standalone PaginationSimple.',
      control: { type: 'boolean' },
      table: { defaultValue: { summary: 'true' } }
    },
    pageChange: {
      description: 'Emitted with the page the user picks.',
      action: 'pageChange',
      control: false
    },
    pageSizeChange: {
      description: 'Emitted with the page size the user picks.',
      action: 'pageSizeChange',
      control: false
    }
  },
  render: args => ({
    props: args,
    // `page` and `pageSize` are bound two-way on purpose: one-way bindings would pin the
    // component's models and the bar would emit without ever moving.
    template: `
      <drgn-pagination-full
        [(page)]="page"
        [(pageSize)]="pageSize"
        ${argsToTemplate(args, { exclude: ['page', 'pageSize'] })}
      />
    `
  })
});

export const Default = meta.story({
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('pagination-range')).toHaveTextContent(
      '1 - 10 di 100 Elementi'
    );

    await userEvent.click(canvas.getByRole('combobox', { name: 'Vai a pagina' }));
    await userEvent.click(
      within(canvasElement.ownerDocument.body).getByRole('option', { name: '4' })
    );

    await expect(args.pageChange).toHaveBeenCalledWith(4);
    // The two-way binding moved the bar to the page the user picked.
    await expect(canvas.getByTestId('pagination-range')).toHaveTextContent(
      '31 - 40 di 100 Elementi'
    );
  }
});

/** The design's mobile form: the range and the cursor tile only. */
export const RangeAndNav = meta.story({
  args: { showPageSize: false, showPageJumper: false }
});

export const WithoutPageSize = meta.story({
  args: { showPageSize: false }
});

export const WithoutPageJumper = meta.story({
  args: { showPageJumper: false }
});

export const WithoutNav = meta.story({
  args: { showNav: false }
});

export const EmptyResultSet = meta.story({
  args: { totalItems: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByTestId('pagination-range')).toHaveTextContent('0 - 0 di 0 Elementi');
  }
});
