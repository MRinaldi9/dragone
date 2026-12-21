import { Component, signal } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, screen, waitFor } from 'storybook/test';

import { ChipSelected } from '@dragone/ui/chip';
import { Tab, TabContainer } from '@dragone/ui/tab';
import { TitleBar, type TitleBarActionItem } from '@dragone/ui/title-bar';

import preview from '../../../../../.storybook/preview';
import { FilterActions } from './filter-actions/filter-actions';
import { FilterChipGroup } from './filter-chip-group/filter-chip-group';
import { FilterDrawer } from './filter-drawer/filter-drawer';
import { FilterPanel } from './filter-panel/filter-panel';
import { FilterSectionTitle } from './filter-section-title/filter-section-title';
import { FilterSidebar } from './filter-sidebar/filter-sidebar';
import { FilterSummary, type FilterSummaryItem } from './filter-summary/filter-summary';

const SUMMARY_ITEMS: readonly FilterSummaryItem[] = [
  { id: 'city', label: 'Milano', removeAriaLabel: 'Rimuovi Milano' },
  { id: 'status', label: 'Aperto', removeAriaLabel: 'Rimuovi Aperto' }
];

const CITIES: readonly string[] = [
  'Milano',
  'Roma',
  'Napoli',
  'Torino',
  'Palermo',
  'Genova',
  'Bologna',
  'Firenze',
  'Bari',
  'Catania'
];

@Component({
  selector: 'drgn-filter-horizontal-panel-demo',
  imports: [TitleBar, FilterPanel, FilterSummary, FilterActions],
  template: `
    <drgn-title-bar
      title="Progetti"
      subtitle="12 elementi"
      [actions]="actions"
      (actionClick)="open.set(!open())"
    />
    <drgn-filter-panel [open]="open()" (openChange)="open.set($event)">
      <drgn-filter-summary [items]="items()" (itemRemove)="removeItem($event)" />
      <drgn-filter-actions (apply)="applied.set(true)" (resetFilters)="reset()" />
    </drgn-filter-panel>
    <p data-testid="apply-status">{{ applied() ? 'Applicati' : 'In attesa' }}</p>
  `,
  styles:
    ':host { display: block; inline-size: 100%; max-inline-size: 1280px; min-inline-size: 0; }'
})
class HorizontalPanelDemo {
  readonly actions: readonly TitleBarActionItem[] = [{ label: 'Filtri' }];
  readonly open = signal(false);
  readonly items = signal<readonly FilterSummaryItem[]>(SUMMARY_ITEMS);
  readonly applied = signal(false);

  removeItem(item: FilterSummaryItem): void {
    this.items.update(current => current.filter(entry => entry.id !== item.id));
  }

  reset(): void {
    this.items.set([]);
    this.applied.set(false);
  }
}

@Component({
  selector: 'drgn-filter-horizontal-with-tabs-demo',
  imports: [TitleBar, FilterPanel, Tab, TabContainer],
  template: `
    <drgn-title-bar title="Pratiche" [actions]="actions" (actionClick)="open.set(!open())" />
    <drgn-filter-panel surface="base" [open]="open()" (openChange)="open.set($event)">
      <drgn-tab-container ariaLabel="Sezioni dei filtri">
        <drgn-tab value="anagrafica" label="Anagrafica">
          <p>Dati anagrafici della pratica</p>
        </drgn-tab>
        <drgn-tab value="stato" label="Stato">
          <p>Stato corrente della pratica</p>
        </drgn-tab>
      </drgn-tab-container>
    </drgn-filter-panel>
  `,
  styles:
    ':host { display: block; inline-size: 100%; max-inline-size: 1280px; min-inline-size: 0; }'
})
class HorizontalWithTabsDemo {
  readonly actions: readonly TitleBarActionItem[] = [{ label: 'Filtri' }];
  readonly open = signal(false);
}

@Component({
  selector: 'drgn-filter-drawer-desktop-demo',
  imports: [
    TitleBar,
    FilterDrawer,
    FilterSectionTitle,
    FilterChipGroup,
    FilterActions,
    ChipSelected
  ],
  template: `
    <drgn-title-bar title="Pratiche" [actions]="actions" (actionClick)="open.set(true)" />
    <drgn-filter-drawer title="Filtri" [(open)]="open">
      <drgn-filter-section-title
        title="Anagrafica"
        popoverTitle="Dati anagrafici"
        popoverDescription="Modifica i dati anagrafici della pratica"
      />
      <drgn-filter-chip-group ariaLabel="Stato">
        <button type="button" drgn-chip-selected>Aperto</button>
        <button type="button" drgn-chip-selected>Chiuso</button>
        <button type="button" drgn-chip-selected>Sospeso</button>
      </drgn-filter-chip-group>
      <drgn-filter-chip-group overflow="scroll" ariaLabel="Città">
        @for (city of cities; track city) {
          <button type="button" drgn-chip-selected>{{ city }}</button>
        }
      </drgn-filter-chip-group>
      <p>
        Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut
        labore et dolore magna aliqua.
      </p>
      <p>
        Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea
        commodo consequat.
      </p>
      <p>
        Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla
        pariatur.
      </p>
      <p>
        Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit
        anim id est laborum.
      </p>
      <p>
        Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque
        laudantium, totam rem aperiam.
      </p>
      <p>
        Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia
        consequuntur magni dolores eos.
      </p>
      <drgn-filter-actions />
    </drgn-filter-drawer>
  `,
  styles:
    ':host { display: block; inline-size: 100%; max-inline-size: 1280px; min-inline-size: 0; }'
})
class DrawerDesktopDemo {
  readonly actions: readonly TitleBarActionItem[] = [{ label: 'Filtri' }];
  readonly open = signal(false);
  readonly cities: readonly string[] = CITIES;
}

@Component({
  selector: 'drgn-filter-drawer-mobile-demo',
  imports: [
    TitleBar,
    FilterDrawer,
    FilterSectionTitle,
    FilterChipGroup,
    FilterActions,
    ChipSelected
  ],
  template: `
    <drgn-title-bar title="Pratiche" [actions]="actions" (actionClick)="open.set(true)" />
    <drgn-filter-drawer layout="mobile" title="Filtri" [(open)]="open">
      <drgn-filter-section-title
        title="Anagrafica"
        popoverTitle="Dati anagrafici"
        popoverDescription="Modifica i dati anagrafici della pratica"
      />
      <drgn-filter-chip-group ariaLabel="Stato">
        <button type="button" drgn-chip-selected>Aperto</button>
        <button type="button" drgn-chip-selected>Chiuso</button>
      </drgn-filter-chip-group>
      <p>Contenuto dei filtri proiettato nel cassetto mobile</p>
      <drgn-filter-actions />
    </drgn-filter-drawer>
  `,
  styles:
    ':host { display: block; inline-size: 100%; max-inline-size: 1280px; min-inline-size: 0; }'
})
class DrawerMobileDemo {
  readonly actions: readonly TitleBarActionItem[] = [{ label: 'Filtri' }];
  readonly open = signal(false);
}

@Component({
  selector: 'drgn-filter-sidebar-desktop-demo',
  imports: [TitleBar, FilterSidebar],
  template: `
    <drgn-title-bar title="Pratiche" [actions]="actions" (actionClick)="visible.set(!visible())" />
    @if (visible()) {
      <drgn-filter-sidebar layout="desktop" title="Filtri">
        <p>Contenuto dei filtri</p>
      </drgn-filter-sidebar>
    }
  `,
  styles:
    ':host { display: block; inline-size: 100%; max-inline-size: 1280px; min-inline-size: 0; }'
})
class SidebarDesktopDemo {
  readonly actions: readonly TitleBarActionItem[] = [{ label: 'Filtri' }];
  readonly visible = signal(true);
}

@Component({
  selector: 'drgn-filter-sidebar-mobile-demo',
  imports: [TitleBar, FilterSidebar],
  template: `
    <drgn-title-bar title="Pratiche" [actions]="actions" (actionClick)="mobileOpen.set(true)" />
    <drgn-filter-sidebar layout="mobile" title="Filtri" [(mobileOpen)]="mobileOpen">
      <p>Contenuto dei filtri</p>
    </drgn-filter-sidebar>
  `,
  styles:
    ':host { display: block; inline-size: 100%; max-inline-size: 1280px; min-inline-size: 0; }'
})
class SidebarMobileDemo {
  readonly actions: readonly TitleBarActionItem[] = [{ label: 'Filtri' }];
  readonly mobileOpen = signal(false);
}

const meta = preview.meta({
  title: 'Dragone/UI/Filter',
  component: FilterPanel,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Filter shells driven from a TitleBar action: the collapsible panel (plain or with ' +
          'tabs), the modal drawer (desktop and full-viewport mobile) with the section info ' +
          'popover and the chip group overflow variants, and the sidebar (inline desktop or ' +
          'drawer on mobile).'
      }
    }
  },
  decorators: [
    moduleMetadata({
      imports: [
        TitleBar,
        Tab,
        TabContainer,
        ChipSelected,
        FilterActions,
        FilterChipGroup,
        FilterDrawer,
        FilterPanel,
        FilterSectionTitle,
        FilterSidebar,
        FilterSummary,
        HorizontalPanelDemo,
        HorizontalWithTabsDemo,
        DrawerDesktopDemo,
        DrawerMobileDemo,
        SidebarDesktopDemo,
        SidebarMobileDemo
      ]
    })
  ]
});

/** Horizontal topology: the TitleBar action toggles a panel with the summary and the action bar. */
export const HorizontalPanel = meta.story({
  render: args => ({
    props: args,
    template: `<drgn-filter-horizontal-panel-demo />`
  }),
  play: async ({ canvas, userEvent, step }) => {
    await step('starts with the panel closed', async () => {
      await waitFor(() =>
        expect(canvas.queryByRole('button', { name: 'Applica filtri' })).toBeNull()
      );
    });

    await step('opens the panel from the TitleBar action', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Filtri' }));
      await waitFor(() =>
        expect(canvas.getByRole('button', { name: 'Applica filtri' })).toBeVisible()
      );
    });

    await step('removes a chip from the summary', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Rimuovi Milano' }));
      await waitFor(() =>
        expect(canvas.queryByRole('button', { name: 'Rimuovi Milano' })).toBeNull()
      );
    });

    await step('applies the filters', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Applica filtri' }));
      await waitFor(() => expect(canvas.getByText('Applicati')).toBeVisible());
    });

    await step('closes the panel from the TitleBar action', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Filtri' }));
      await waitFor(() =>
        expect(canvas.queryByRole('button', { name: 'Applica filtri' })).toBeNull()
      );
    });
  }
});

/** Horizontal topology on the base surface: the TitleBar action toggles the panel with its tabs. */
export const HorizontalWithTabs = meta.story({
  render: args => ({
    props: args,
    template: `<drgn-filter-horizontal-with-tabs-demo />`
  }),
  play: async ({ canvas, userEvent, step }) => {
    await step('starts with the tab list hidden in the closed panel', async () => {
      await waitFor(() => expect(canvas.queryByRole('tablist')).toBeNull());
      await waitFor(() => expect(canvas.queryByRole('tabpanel', { name: 'Stato' })).toBeNull());
    });

    await step('opens the panel from the TitleBar action', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Filtri' }));
      await waitFor(() => expect(canvas.getByRole('tablist')).toBeVisible());
      await waitFor(() => expect(canvas.getByRole('tab', { name: 'Anagrafica' })).toBeVisible());
    });

    await step('selects the second tab', async () => {
      await userEvent.click(canvas.getByRole('tab', { name: 'Stato' }));
      await waitFor(() => expect(canvas.getByRole('tabpanel', { name: 'Stato' })).toBeVisible());
    });

    await step('hides the tab list again when the panel closes', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Filtri' }));
      await waitFor(() => expect(canvas.queryByRole('tablist')).toBeNull());
    });
  }
});

/**
 * Desktop drawer topology: the TitleBar action opens the drawer with the info popover, the chip
 * groups and the anchored footer.
 */
export const DrawerDesktop = meta.story({
  render: args => ({
    props: args,
    template: `<drgn-filter-drawer-desktop-demo />`
  }),
  play: async ({ canvas, userEvent, step }) => {
    await step('starts with the drawer closed', async () => {
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    await step('opens the drawer from the TitleBar action', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Filtri' }));
      await waitFor(() => expect(screen.getByRole('dialog', { name: 'Filtri' })).toBeVisible());
      await waitFor(() => expect(screen.getByRole('group', { name: 'Stato' })).toBeVisible());
      await waitFor(() => expect(screen.getByRole('group', { name: 'Città' })).toBeVisible());
    });

    await step('opens the section info popover', async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Informazioni sulla sezione' }));
      await waitFor(() => expect(screen.getByText('Dati anagrafici')).toBeVisible());
    });

    await step('closes the popover with Escape while the drawer stays open', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByText('Dati anagrafici')).toBeNull());
      await waitFor(() => expect(screen.getByRole('dialog', { name: 'Filtri' })).toBeVisible());
    });

    await step('anchors the action bar under a scrollable body', async () => {
      const dialog = screen.getByRole('dialog', { name: 'Filtri' });
      const body = dialog.querySelector('.filter-drawer-body') as HTMLElement;
      expect(getComputedStyle(body).overflowY).toBe('auto');

      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Applica filtri' })).toBeVisible()
      );
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Elimina filtri' })).toBeVisible()
      );

      const footer = dialog.querySelector('.filter-drawer-footer') as HTMLElement;
      const apply = screen.getByRole('button', { name: 'Applica filtri' });
      const reset = screen.getByRole('button', { name: 'Elimina filtri' });
      expect(footer.contains(apply)).toBe(true);
      expect(footer.contains(reset)).toBe(true);
    });

    await step('closes the drawer from the close button', async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });
  }
});

/** Mobile drawer topology: the TitleBar action opens the full-viewport drawer. */
export const DrawerMobile = meta.story({
  render: args => ({
    props: args,
    template: `<drgn-filter-drawer-mobile-demo />`
  }),
  play: async ({ canvas, userEvent, step }) => {
    await step('starts with the drawer closed', async () => {
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    await step('opens the full-viewport drawer from the TitleBar action', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Filtri' }));
      await waitFor(() => expect(screen.getByRole('dialog', { name: 'Filtri' })).toBeVisible());

      const panel = screen.getByRole('dialog', { name: 'Filtri' });
      const rect = panel.getBoundingClientRect();
      expect(rect.width).toBeGreaterThanOrEqual(document.documentElement.clientWidth);
      expect(rect.height).toBeGreaterThanOrEqual(document.documentElement.clientHeight);
    });

    await step('closes the drawer from the close button', async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });
  }
});

/**
 * Desktop sidebar topology: the inline region next to the content, toggled from the TitleBar
 * action.
 */
export const SidebarDesktop = meta.story({
  render: args => ({
    props: args,
    template: `<drgn-filter-sidebar-desktop-demo />`
  }),
  play: async ({ canvas, userEvent, step }) => {
    await step('shows the inline region with the projected content', async () => {
      await waitFor(() => expect(canvas.getByRole('region', { name: 'Filtri' })).toBeVisible());
      await waitFor(() => expect(canvas.getByText('Contenuto dei filtri')).toBeVisible());
    });

    await step('hides the inline region from the TitleBar action', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Filtri' }));
      await waitFor(() => expect(canvas.queryByRole('region', { name: 'Filtri' })).toBeNull());
    });

    await step('restores the inline region from the TitleBar action', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Filtri' }));
      await waitFor(() => expect(canvas.getByRole('region', { name: 'Filtri' })).toBeVisible());
    });
  }
});

/**
 * Mobile sidebar topology: the content moves into the filter drawer opened from the TitleBar
 * action.
 */
export const SidebarMobile = meta.story({
  render: args => ({
    props: args,
    template: `<drgn-filter-sidebar-mobile-demo />`
  }),
  play: async ({ canvas, userEvent, step }) => {
    await step('starts without an inline region or a drawer panel', async () => {
      await waitFor(() => expect(canvas.queryByRole('region', { name: 'Filtri' })).toBeNull());
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    await step('opens the filter drawer from the TitleBar action', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Filtri' }));
      await waitFor(() => expect(screen.getByRole('dialog', { name: 'Filtri' })).toBeVisible());
      await waitFor(() => expect(screen.getByText('Contenuto dei filtri')).toBeVisible());
    });

    await step('closes the drawer from the close button', async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Chiudi' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });
  }
});
