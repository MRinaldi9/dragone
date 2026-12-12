import { RouterModule, RouterOutlet } from '@angular/router';
import { faSolidHouse } from '@ng-icons/font-awesome/solid';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';

import preview from '../../../../../.storybook/preview';
import { Breadcrumb } from './breadcrumb';
import { BreadcrumbItem } from './breadcrumb-item/breadcrumb-item';
import fakeRoutes from './test.routes';

const meta = preview.meta({
  title: 'Dragone/UI/Breadcrumb',
  component: Breadcrumb,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [BreadcrumbItem, RouterOutlet, RouterModule.forRoot(fakeRoutes, { useHash: true })]
    })
  ],
  args: {
    breadcrumbs: [
      {
        label: 'quis',
        routerLink: '/',
        icon: faSolidHouse
      },
      {
        label: 'ullam',
        routerLink: '/category'
      },
      {
        label: 'officiis',
        routerLink: '/category/subcategory'
      },
      {
        label: 'deleniti',
        routerLink: '/category/subcategory/1'
      },
      {
        label: 'laudantium',
        routerLink: '/category/subcategory/2'
      },
      {
        label: 'voluptatem ipsum'
      }
    ]
  },
  argTypes: {
    breadcrumbs: { control: { type: 'object' } }
  }
});

export const BreadcrumbDefault = meta.story({
  render: args => ({
    props: args,
    template: `
      <div style="display:flex; flex-direction: column; gap: 2rem; align-items: center; padding: 2rem;">
        <drgn-breadcrumb ${argsToTemplate(args)} />
        <router-outlet/>
      </div>
    `
  })
});
