import type { StatusType } from '@dragone/ui/utils';

import preview from '../../../../../.storybook/preview';
import { Tag } from './tag';

type TagStory = Tag & {
  content: string;
  status: StatusType;
};

const meta = preview.type<{ args: Partial<Omit<TagStory, keyof Tag>> }>().meta({
  title: 'Dragone/UI/Tag',
  component: Tag,
  tags: ['autodocs'],
  args: {
    content: 'Label Tag',
    status: 'neutral'
  },
  argTypes: {
    status: {
      control: { type: 'select' },
      options: ['danger', 'info', 'success', 'warning', 'neutral'],
      description: 'Variante visiva del tag che indica lo stato'
    },
    ariaLabel: {
      control: { type: 'text' },
      description: 'Etichetta accessibile personalizzata per screen reader'
    },
    content: {
      control: { type: 'text' },
      description: 'Contenuto testuale del tag (1-2 parole)'
    }
  }
});

export const Neutral = meta.story({
  args: {
    content: 'Dragone',
    status: 'neutral'
  },
  render: args => ({
    props: args,
    template: `<drgn-tag [status]="status" [ariaLabel]="ariaLabel">{{ content }}</drgn-tag>`
  })
});

export const Info = meta.story({
  args: {
    content: 'Info',
    status: 'info'
  },
  render: args => ({
    props: args,
    template: `<drgn-tag [status]="status" [ariaLabel]="ariaLabel">{{ content }}</drgn-tag>`
  })
});

export const Success = meta.story({
  args: {
    content: 'Success',
    status: 'success'
  },
  render: args => ({
    props: args,
    template: `<drgn-tag [status]="status" [ariaLabel]="ariaLabel">{{ content }}</drgn-tag>`
  })
});

export const Warning = meta.story({
  args: {
    content: 'Warning',
    status: 'warning'
  },
  render: args => ({
    props: args,
    template: `<drgn-tag [status]="status" [ariaLabel]="ariaLabel">{{ content }}</drgn-tag>`
  })
});

export const Alert = meta.story({
  args: {
    content: 'Danger',
    status: 'danger'
  },
  render: args => ({
    props: args,
    template: `<drgn-tag [status]="status" [ariaLabel]="ariaLabel">{{ content }}</drgn-tag>`
  })
});

export const WithAriaLabel = meta.story({
  args: {
    content: 'Nuovo',
    status: 'info',
    ariaLabel: 'Contenuto nuovo'
  },
  render: args => ({
    props: args,
    template: `<drgn-tag [status]="status" [ariaLabel]="ariaLabel">{{ content }}</drgn-tag>`
  })
});

export const AllVariants = meta.story({
  render: () => ({
    template: `
      <div style="display: flex; gap: 12px; flex-wrap: wrap; align-items: center;">
        <drgn-tag status="neutral">Neutral</drgn-tag>
        <drgn-tag status="info">Info</drgn-tag>
        <drgn-tag status="success">Success</drgn-tag>
        <drgn-tag status="warning">Warning</drgn-tag>
        <drgn-tag status="danger">Danger</drgn-tag>
      </div>
    `
  })
});
