import {
  Component,
  DestroyRef,
  Injector,
  TemplateRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  type Signal
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, type RenderResult } from '@wismaz/vitest-browser-angular';
import { NgpDialogManager, type NgpDialogRef } from 'ng-primitives/dialog';
import { firstValueFrom } from 'rxjs';
import { page, userEvent } from 'vitest/browser';

import { ChipSelected } from '@dragone/ui/chip';
import { Tab, TabContainer } from '@dragone/ui/tab';
import { TitleBar, type TitleBarActionItem } from '@dragone/ui/title-bar';
import type { LayoutType, ThemeType } from '@dragone/ui/utils';

import {
  FilterActions,
  FilterChipGroup,
  type FilterChipOverflow,
  FilterDrawer,
  FilterPanel,
  type FilterPanelSurface,
  FilterSectionTitle,
  FilterSidebar,
  FilterSummary,
  type FilterSummaryItem
} from '../public-api';
import { FilterDrawerPanel } from './filter-drawer-panel/filter-drawer-panel';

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

const closeOpenDialogs = async (): Promise<void> => {
  const manager = TestBed.inject(NgpDialogManager);
  if (manager.openDialogs.length > 0) {
    manager.closeAll();
    await firstValueFrom(manager.afterAllClosed);
  }
  // The portaled panel stays in the document until its exit animation ends, and its component
  // styles are unmounted with the instance: the mount helpers wait until no dialog is left, so a
  // test never reads a dying panel with no styles applied or matches two dialogs at once.
  await expect.poll(() => page.getByRole('dialog').elements()).toHaveLength(0);
};

type RawGlobMeta = {
  glob: (
    pattern: string,
    options: { query: string; import: string; eager: boolean }
  ) => Record<string, string>;
};

const adrDocuments = (import.meta as ImportMeta & RawGlobMeta).glob(
  '../../../../../docs/adr/0011-filter-shells-and-table-integration.md',
  {
    query: '?raw',
    import: 'default',
    eager: true
  }
);

const filterPanelCss = (import.meta as ImportMeta & RawGlobMeta).glob(
  './filter-panel/filter-panel.css',
  {
    query: '?raw',
    import: 'default',
    eager: true
  }
);

const filterDrawerCss = (import.meta as ImportMeta & RawGlobMeta).glob(
  './filter-drawer/filter-drawer.css',
  {
    query: '?raw',
    import: 'default',
    eager: true
  }
);

const filterDrawerPanelCss = (import.meta as ImportMeta & RawGlobMeta).glob(
  './filter-drawer-panel/filter-drawer-panel.css',
  {
    query: '?raw',
    import: 'default',
    eager: true
  }
);

const filterStories = (import.meta as ImportMeta & RawGlobMeta).glob('./filter.stories.ts', {
  query: '?raw',
  import: 'default',
  eager: true
});

const filterChipGroupCss = (import.meta as ImportMeta & RawGlobMeta).glob(
  './filter-chip-group/filter-chip-group.css',
  {
    query: '?raw',
    import: 'default',
    eager: true
  }
);

const filterSectionTitleCss = (import.meta as ImportMeta & RawGlobMeta).glob(
  './filter-section-title/filter-section-title.css',
  {
    query: '?raw',
    import: 'default',
    eager: true
  }
);

const filterActionsCss = (import.meta as ImportMeta & RawGlobMeta).glob(
  './filter-actions/filter-actions.css',
  {
    query: '?raw',
    import: 'default',
    eager: true
  }
);

const filterSummaryCss = (import.meta as ImportMeta & RawGlobMeta).glob(
  './filter-summary/filter-summary.css',
  {
    query: '?raw',
    import: 'default',
    eager: true
  }
);

const chipSelectedCss = (import.meta as ImportMeta & RawGlobMeta).glob(
  '../../chip/src/chip-selected/chip-selected.css',
  {
    query: '?raw',
    import: 'default',
    eager: true
  }
);

const componentsCss = (import.meta as ImportMeta & RawGlobMeta).glob('../../src/components.css', {
  query: '?raw',
  import: 'default',
  eager: true
});

const strayLibraryLocks = (import.meta as ImportMeta & RawGlobMeta).glob('../../pnpm-lock.yaml', {
  query: '?raw',
  import: 'default',
  eager: true
});

const firstRaw = (sources: Record<string, string>): string => Object.values(sources)[0] ?? '';

const ruleBlocks = (css: string): string[] => css.match(/[^{}]+\{[^{}]*\}/g) ?? [];

const resolvedTokenValue = (token: string, property: string): string => {
  const probe = document.createElement('span');
  probe.style.setProperty(property, `var(${token})`);
  document.body.append(probe);
  const value = getComputedStyle(probe).getPropertyValue(property).trim();
  probe.remove();
  return value;
};

const expectGuardedHiddenPlayAssertions = (source: string): void => {
  const hiddenAssertions = source
    .split(';')
    .map(statement => statement.trim())
    .filter(statement =>
      /\.not\.(toBeInTheDocument|toBeVisible|toBeNull)\b|\.toBeNull\(\)/.test(statement)
    );

  expect(hiddenAssertions.length).toBeGreaterThan(0);
  for (const assertion of hiddenAssertions) {
    expect(assertion).toMatch(/queryBy(Role|TestId|Text|LabelText)/);
    expect(assertion).toContain('waitFor(');
  }
};

const expectGuardedPresenceAssertions = (source: string): void => {
  const presenceAssertions = source
    .split(';')
    .map(statement => statement.trim())
    .filter(statement => /\.toBeVisible\(\)/.test(statement));

  expect(presenceAssertions.length).toBeGreaterThan(0);
  for (const assertion of presenceAssertions) {
    expect(assertion).toContain('waitFor(');
  }
};

const flatSource = (source: string): string => source.replace(/\s+/g, '');

const expectFlatSourceContains = (source: string, expected: string): void => {
  expect(flatSource(source)).toContain(flatSource(expected));
};

const DEMO_SHELL_STYLES =
  "':host { display: block; inline-size: 100%; max-inline-size: 1280px; min-inline-size: 0; }'";

const expectDemoShellWidth = (source: string, selector: string): void => {
  const start = source.indexOf(`selector: '${selector}'`);
  expect(start).toBeGreaterThan(-1);

  const decorator = source.slice(start, source.indexOf('class ', start));
  expect(decorator).toContain('styles:');
  expect(decorator).toContain(DEMO_SHELL_STYLES);
};

@Component({
  imports: [FilterPanel],
  template: `
    <button type="button" (click)="panel().toggle()">Toggle panel</button>
    <drgn-filter-panel
      data-testid="panel"
      [open]="open()"
      [defaultOpen]="defaultOpen()"
      [disabled]="disabled()"
      [surface]="surface()"
      (openChange)="openChange.emit($event)"
    >
      <p>Contenuto del pannello</p>
    </drgn-filter-panel>
    <span data-testid="panel-open-input">{{ open() }}</span>
  `
})
class PanelHost {
  readonly open = input<boolean>();
  readonly defaultOpen = input(false);
  readonly disabled = input(false);
  readonly surface = input<FilterPanelSurface>('subtle');
  readonly panel = viewChild.required(FilterPanel);
  readonly openChange = output<boolean>();
}

@Component({
  imports: [FilterPanel, Tab, TabContainer],
  template: `
    <drgn-filter-panel [open]="true">
      <drgn-tab-container ariaLabel="Sezioni dei filtri">
        <drgn-tab value="anagrafica" label="Anagrafica" />
        <drgn-tab value="stato" label="Stato" />
      </drgn-tab-container>
    </drgn-filter-panel>
  `
})
class PanelTabsHost {}

@Component({
  imports: [FilterActions, FilterDrawer],
  template: `
    <button type="button" (click)="open.set(true)">Apri i filtri</button>
    <drgn-filter-drawer
      [title]="title()"
      [closeButtonLabel]="closeButtonLabel()"
      [layout]="layout()"
      [(open)]="open"
    >
      <p data-testid="drawer-projected">Contenuto dei filtri</p>
      <drgn-filter-actions />
    </drgn-filter-drawer>
    <span data-testid="drawer-open">{{ open() }}</span>
  `
})
class DrawerHost {
  readonly open = signal(false);
  readonly title = input('Filtri');
  readonly closeButtonLabel = input('Chiudi');
  readonly layout = input<LayoutType>('desktop');
}

@Component({
  imports: [FilterSidebar],
  template: `
    <button type="button" (click)="mobileOpen.set(true)">Apri i filtri</button>
    <drgn-filter-sidebar
      data-testid="sidebar"
      [layout]="layout()"
      [theme]="theme()"
      [title]="title()"
      [closeButtonLabel]="closeButtonLabel()"
      [(mobileOpen)]="mobileOpen"
    >
      <p data-testid="sidebar-projected">Contenuto dei filtri</p>
    </drgn-filter-sidebar>
    <span data-testid="sidebar-mobile-open">{{ mobileOpen() }}</span>
  `
})
class SidebarHost {
  readonly layout = input<LayoutType>('desktop');
  readonly theme = input<ThemeType | undefined>(undefined);
  readonly title = input('Filtri');
  readonly closeButtonLabel = input('Chiudi');
  readonly mobileOpen = signal(false);
}

@Component({
  imports: [FilterChipGroup, ChipSelected],
  template: `
    <drgn-filter-chip-group [overflow]="overflow()" [ariaLabel]="ariaLabel()">
      <button type="button" drgn-chip-selected>Aperto</button>
      <button type="button" drgn-chip-selected>Chiuso</button>
    </drgn-filter-chip-group>
  `
})
class ChipGroupHost {
  readonly overflow = input<FilterChipOverflow>('wrap');
  readonly ariaLabel = input<string | undefined>(undefined);
}

@Component({
  imports: [FilterActions, FilterChipGroup, FilterDrawer, FilterSectionTitle, ChipSelected],
  template: `
    <button type="button" (click)="open.set(true)">Apri i filtri</button>
    <drgn-filter-drawer [(open)]="open">
      <drgn-filter-section-title title="Anagrafica" />
      <drgn-filter-chip-group ariaLabel="Stato">
        <button type="button" drgn-chip-selected>Aperto</button>
        <button type="button" drgn-chip-selected>Chiuso</button>
        <button type="button" drgn-chip-selected>Sospeso</button>
      </drgn-filter-chip-group>
      <p>Contenuto del primo blocco di filtri proiettato nel cassetto.</p>
      <p>Contenuto del secondo blocco di filtri proiettato nel cassetto.</p>
      <p>Contenuto del terzo blocco di filtri proiettato nel cassetto.</p>
      <p>Contenuto del quarto blocco di filtri proiettato nel cassetto.</p>
      <p>Contenuto del quinto blocco di filtri proiettato nel cassetto.</p>
      <p>Contenuto del sesto blocco di filtri proiettato nel cassetto.</p>
      <drgn-filter-actions />
    </drgn-filter-drawer>
  `
})
class DrawerChipSquashHost {
  readonly open = signal(false);
}

@Component({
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
class DrawerDesktopStoryHost {
  readonly actions: readonly TitleBarActionItem[] = [{ label: 'Filtri' }];
  readonly open = signal(false);
  readonly cities: readonly string[] = CITIES;
}

@Component({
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
class DrawerMobileStoryHost {
  readonly actions: readonly TitleBarActionItem[] = [{ label: 'Filtri' }];
  readonly open = signal(false);
}

@Component({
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
class SidebarMobileStoryHost {
  readonly actions: readonly TitleBarActionItem[] = [{ label: 'Filtri' }];
  readonly mobileOpen = signal(false);
}

@Component({
  imports: [FilterSectionTitle],
  template: `
    <drgn-filter-section-title
      title="Anagrafica"
      popoverTitle="Dati anagrafici"
      popoverDescription="Modifica i dati anagrafici della pratica"
    />
    <p class="section-follow-up">Contenuto della sezione sotto il titolo</p>
  `,
  styles: ['.section-follow-up { min-block-size: 480px; margin: 0; }']
})
class SectionTitleFlowHost {}

@Component({
  imports: [FilterDrawerPanel, FilterActions],
  template: `
    <ng-template #content>
      <drgn-filter-drawer-panel title="Filtri" [actions]="actionsTemplate()">
        <p data-testid="panel-projected-body">Contenuto del pannello</p>
      </drgn-filter-drawer-panel>
    </ng-template>
    <ng-template #actionsTpl>
      <drgn-filter-actions />
    </ng-template>
    <button type="button" (click)="openPanel()">Apri il pannello</button>
  `
})
class DrawerPanelActionsHost {
  private readonly content = viewChild.required('content', { read: TemplateRef });
  // A class member named like the `#actionsTpl` reference would be shadowed by it inside #content.
  private readonly actionsTemplate = viewChild.required('actionsTpl', { read: TemplateRef });
  private readonly manager = inject(NgpDialogManager);
  private readonly injector = inject(Injector);
  private ref: NgpDialogRef | null = null;

  constructor() {
    // The dialog is portaled outside this view: without this it would outlive its owner.
    inject(DestroyRef).onDestroy(() => this.ref?.close());
  }

  openPanel(): void {
    const ref = this.manager.open(this.content(), {
      injector: this.injector,
      modal: true
    });

    this.ref = ref;
    ref.closed.subscribe(() => {
      this.ref = null;
    });
  }
}

@Component({
  imports: [FilterDrawer],
  template: `
    <button type="button" (click)="open.set(true)">Apri i filtri</button>
    <drgn-filter-drawer [(open)]="open">
      <p data-testid="drawer-body-only">Solo corpo del cassetto</p>
    </drgn-filter-drawer>
  `
})
class DrawerWithoutActionsHost {
  readonly open = signal(false);
}

type DrawerHostInputs = {
  title?: string;
  closeButtonLabel?: string;
  layout?: LayoutType;
};

type SidebarHostInputs = {
  layout?: LayoutType | Signal<LayoutType>;
  theme?: ThemeType;
  title?: string;
  closeButtonLabel?: string;
};

const mountDrawer = async (inputs?: DrawerHostInputs): Promise<RenderResult<DrawerHost>> => {
  const rendered = await render(DrawerHost, { inputs });
  await closeOpenDialogs();
  return rendered;
};

const openDrawer = async (inputs?: DrawerHostInputs): Promise<void> => {
  const { locator } = await mountDrawer(inputs);

  await locator.getByRole('button', { name: 'Apri i filtri' }).click();
  await expect.element(page.getByRole('dialog')).toBeInTheDocument();
};

const mountSidebar = async (inputs?: SidebarHostInputs): Promise<RenderResult<SidebarHost>> => {
  const rendered = await render(SidebarHost, { inputs });
  await closeOpenDialogs();
  return rendered;
};

const openChipDrawer = async (): Promise<void> => {
  const { locator } = await render(DrawerChipSquashHost);
  await closeOpenDialogs();

  await locator.getByRole('button', { name: 'Apri i filtri' }).click();
  await expect.element(page.getByRole('dialog')).toBeInTheDocument();
};

const mountDrawerDesktopStory = async (): Promise<RenderResult<DrawerDesktopStoryHost>> => {
  const rendered = await render(DrawerDesktopStoryHost);
  await closeOpenDialogs();
  return rendered;
};

const mountDrawerMobileStory = async (): Promise<RenderResult<DrawerMobileStoryHost>> => {
  const rendered = await render(DrawerMobileStoryHost);
  await closeOpenDialogs();
  return rendered;
};

const mountSidebarMobileStory = async (): Promise<RenderResult<SidebarMobileStoryHost>> => {
  const rendered = await render(SidebarMobileStoryHost);
  await closeOpenDialogs();
  return rendered;
};

const openDrawerDesktopStory = async (): Promise<RenderResult<DrawerDesktopStoryHost>> => {
  const rendered = await mountDrawerDesktopStory();

  await rendered.locator.getByRole('button', { name: 'Filtri' }).click();
  await expect.element(page.getByTestId('filter-drawer-panel')).toBeVisible();

  return rendered;
};

const openSectionPopover = async (): Promise<void> => {
  await page.getByRole('button', { name: 'Informazioni sulla sezione' }).click();
  await expect.element(page.getByTestId('filter-section-popover')).toBeVisible();
};

describe(FilterPanel, () => {
  describe('seam 1: collapsible height animation', () => {
    it('resolves the runtime height variable to the collapsible height and clips the content', async () => {
      const { locator } = await render(PanelHost, { inputs: { open: true } });
      const content = locator.getByTestId('filter-panel-content');
      const element = content.element();

      await expect.element(content).toHaveAttribute('data-open', '');
      await expect
        .poll(() =>
          getComputedStyle(element).getPropertyValue('--ngp-collapsible-content-height').trim()
        )
        .not.toBe('');

      const style = getComputedStyle(element);
      expect(style.getPropertyValue('--drgn-runtime-filter-panel-height').trim()).toBe(
        style.getPropertyValue('--ngp-collapsible-content-height').trim()
      );
      expect(style.overflow).toBe('hidden');
    });

    it('declares the runtime height alias on the collapsible content rule', () => {
      const blocks = ruleBlocks(firstRaw(filterPanelCss));
      const aliasRule = blocks.find(block =>
        block.includes('--drgn-runtime-filter-panel-height: var(--ngp-collapsible-content-height)')
      );

      expect(aliasRule).toBeDefined();
    });

    it('collapses the collapsible content to height 0 while data-closed', async () => {
      const { locator } = await render(PanelHost);
      const content = locator.getByTestId('filter-panel-content');

      await expect.element(content).toHaveAttribute('data-closed', '');
      expect(getComputedStyle(content.element()).height).toBe('0px');
    });

    it('grows the collapsible content back when the panel is open', async () => {
      const { locator } = await render(PanelHost, { inputs: { open: true } });
      const content = locator.getByTestId('filter-panel-content');

      await expect.element(content).toHaveAttribute('data-open', '');
      await expect.element(content).not.toHaveAttribute('hidden');
      expect(getComputedStyle(content.element()).height).not.toBe('0px');
    });

    it('declares the slide-down and slide-up height animations on the enter and exit states', () => {
      const css = firstRaw(filterPanelCss);
      const blocks = ruleBlocks(css);

      expect(css).toMatch(/@keyframes\s+drgn-filter-panel-slide-down/);
      expect(css).toMatch(/@keyframes\s+drgn-filter-panel-slide-up/);

      const enterRules = blocks.filter(block => block.includes('[data-enter]'));
      const exitRules = blocks.filter(block => block.includes('[data-exit]'));

      expect(enterRules.some(block => block.includes('drgn-filter-panel-slide-down'))).toBe(true);
      expect(exitRules.some(block => block.includes('drgn-filter-panel-slide-up'))).toBe(true);
      expect(
        blocks.some(
          block =>
            block.includes('drgn-filter-panel-slide-') &&
            block.includes('--drgn-motion-duration-medium') &&
            block.includes('--drgn-motion-easing-exit')
        )
      ).toBe(true);
    });
  });

  describe('collapsible open state', () => {
    it('marks the host and the collapsible content as closed with the default contentId when open is false', async () => {
      const { locator } = await render(PanelHost, { inputs: { open: false } });
      const panel = locator.getByTestId('panel');
      const content = locator.getByTestId('filter-panel-content');

      await expect.element(panel).toHaveAttribute('data-closed', '');
      await expect.element(content).toHaveAttribute('data-closed', '');
      expect(content.element().id).toMatch(/^drgn-filter-panel-content/);
    });

    it('marks the host and the collapsible content as open when open is true', async () => {
      const { locator } = await render(PanelHost, { inputs: { open: true } });

      await expect.element(locator.getByTestId('panel')).toHaveAttribute('data-open', '');
      await expect
        .element(locator.getByTestId('filter-panel-content'))
        .toHaveAttribute('data-open', '');
    });

    it('marks the host and the collapsible content as open and emits openChange(true) on toggle()', async () => {
      const openChangeSpy = vi.fn<(open: boolean) => void>();
      const { locator } = await render(PanelHost, { outputs: { openChange: openChangeSpy } });

      await locator.getByRole('button', { name: 'Toggle panel' }).click();

      await expect.element(locator.getByTestId('panel')).toHaveAttribute('data-open', '');
      await expect
        .element(locator.getByTestId('filter-panel-content'))
        .toHaveAttribute('data-open', '');
      expect(openChangeSpy).toHaveBeenCalledOnce();
      expect(openChangeSpy).toHaveBeenCalledWith(true);
    });

    it('uses the contentId input for the collapsible content element', async () => {
      const { locator } = await render(FilterPanel, { inputs: { contentId: 'panel-1' } });

      await expect
        .element(locator.getByTestId('filter-panel-content'))
        .toHaveAttribute('id', 'panel-1');
    });

    it('starts open when defaultOpen is true', async () => {
      const { locator } = await render(FilterPanel, { inputs: { defaultOpen: true } });

      await expect.element(locator).toHaveAttribute('data-open', '');
      await expect
        .element(locator.getByTestId('filter-panel-content'))
        .toHaveAttribute('data-open', '');
    });

    it('stays closed when open is false even if defaultOpen is true', async () => {
      const { locator } = await render(FilterPanel, {
        inputs: { open: false, defaultOpen: true }
      });

      await expect.element(locator).toHaveAttribute('data-closed', '');
      await expect
        .element(locator.getByTestId('filter-panel-content'))
        .toHaveAttribute('data-closed', '');
    });

    it('emits openChange(false) when toggle() closes a panel opened through defaultOpen', async () => {
      const openChangeSpy = vi.fn<(open: boolean) => void>();
      const { locator } = await render(PanelHost, {
        inputs: { defaultOpen: true },
        outputs: { openChange: openChangeSpy }
      });
      const content = locator.getByTestId('filter-panel-content');

      await expect.element(content).toHaveAttribute('data-open', '');

      await locator.getByRole('button', { name: 'Toggle panel' }).click();

      await expect.element(content).toHaveAttribute('data-closed', '');
      expect(openChangeSpy).toHaveBeenCalledOnce();
      expect(openChangeSpy).toHaveBeenCalledWith(false);
    });

    it('does not emit openChange when disabled blocks toggle()', async () => {
      const openChangeSpy = vi.fn<(open: boolean) => void>();
      const { locator } = await render(PanelHost, {
        inputs: { disabled: true },
        outputs: { openChange: openChangeSpy }
      });

      await locator.getByRole('button', { name: 'Toggle panel' }).click();

      expect(openChangeSpy).not.toHaveBeenCalled();
      await expect
        .element(locator.getByTestId('filter-panel-content'))
        .toHaveAttribute('data-closed', '');
    });

    it('stays closed while disabled blocks toggle()', async () => {
      const { locator } = await render(PanelHost, { inputs: { disabled: true } });

      await expect.element(locator.getByTestId('panel')).toHaveAttribute('data-closed', '');

      await locator.getByRole('button', { name: 'Toggle panel' }).click();

      await expect.element(locator.getByTestId('panel')).toHaveAttribute('data-closed', '');
      await expect
        .element(locator.getByTestId('filter-panel-content'))
        .toHaveAttribute('data-closed', '');
    });

    it('re-syncs to the open input after an uncontrolled toggle()', async () => {
      const open = signal(false);
      const { locator } = await render(PanelHost, { inputs: { open } });
      const panel = locator.getByTestId('panel');

      await expect.element(panel).toHaveAttribute('data-closed', '');

      await locator.getByRole('button', { name: 'Toggle panel' }).click();
      await expect.element(panel).toHaveAttribute('data-open', '');

      open.set(true);
      await expect.element(locator.getByTestId('panel-open-input')).toHaveTextContent('true');
      await expect.element(panel).toHaveAttribute('data-open', '');

      open.set(false);
      await expect.element(locator.getByTestId('panel-open-input')).toHaveTextContent('false');
      await expect.element(panel).toHaveAttribute('data-closed', '');
    });
  });

  describe('surface state and tab projection', () => {
    it('sets data-surface="subtle" on the host by default', async () => {
      const { locator } = await render(PanelHost);

      await expect.element(locator.getByTestId('panel')).toHaveAttribute('data-surface', 'subtle');
    });

    it('sets data-surface="base" on the host when surface is base', async () => {
      const { locator } = await render(PanelHost, { inputs: { surface: 'base' } });

      await expect.element(locator.getByTestId('panel')).toHaveAttribute('data-surface', 'base');
    });

    it('renders horizontal tabs inside the collapsible body', async () => {
      const { locator } = await render(PanelTabsHost);
      const body = locator.getByTestId('filter-panel-body');
      const tablist = locator.getByRole('tablist');

      await expect.element(body).toBeVisible();
      await expect.element(tablist).toBeVisible();
      await expect.element(tablist).toHaveAttribute('aria-orientation', 'horizontal');
      expect(body.element().contains(tablist.element())).toBe(true);
    });
  });
});

describe(FilterActions, () => {
  describe('reset and apply buttons', () => {
    it('renders the secondary reset button and the primary apply button with their default labels', async () => {
      const { locator } = await render(FilterActions);
      const reset = locator.getByTestId('filter-actions-reset');
      const apply = locator.getByTestId('filter-actions-apply');

      await expect.element(reset).toHaveAttribute('data-semantic', 'secondary');
      await expect.element(reset).toHaveTextContent('Elimina filtri');
      await expect.element(apply).toHaveAttribute('data-semantic', 'primary');
      await expect.element(apply).toHaveTextContent('Applica filtri');
      await expect.element(locator.getByRole('button', { name: 'Elimina filtri' })).toBeVisible();
      await expect.element(locator.getByRole('button', { name: 'Applica filtri' })).toBeVisible();
    });

    it('emits resetFilters and apply when the buttons are clicked', async () => {
      const resetSpy = vi.fn<() => void>();
      const applySpy = vi.fn<() => void>();
      const { locator } = await render(FilterActions, {
        outputs: { resetFilters: resetSpy, apply: applySpy }
      });

      await locator.getByTestId('filter-actions-reset').click();
      await locator.getByTestId('filter-actions-apply').click();

      expect(resetSpy).toHaveBeenCalledOnce();
      expect(applySpy).toHaveBeenCalledOnce();
    });

    it('uses the custom resetLabel and applyLabel', async () => {
      const { locator } = await render(FilterActions, {
        inputs: { resetLabel: 'Reimposta', applyLabel: 'Applica' }
      });

      await expect.element(locator.getByRole('button', { name: 'Reimposta' })).toBeVisible();
      await expect.element(locator.getByRole('button', { name: 'Applica' })).toBeVisible();
    });

    it('does not emit resetFilters when resetDisabled is true', async () => {
      const resetSpy = vi.fn<() => void>();
      const { locator } = await render(FilterActions, {
        inputs: { resetDisabled: true },
        outputs: { resetFilters: resetSpy }
      });
      const reset = locator.getByTestId('filter-actions-reset');

      await expect.element(reset).toBeDisabled();
      await reset.click({ force: true });

      expect(resetSpy).not.toHaveBeenCalled();
    });

    it('does not emit apply when applyDisabled is true', async () => {
      const applySpy = vi.fn<() => void>();
      const { locator } = await render(FilterActions, {
        inputs: { applyDisabled: true },
        outputs: { apply: applySpy }
      });
      const apply = locator.getByTestId('filter-actions-apply');

      await expect.element(apply).toBeDisabled();
      await apply.click({ force: true });

      expect(applySpy).not.toHaveBeenCalled();
    });
  });
});

describe(FilterSummary, () => {
  describe('chips and item removal', () => {
    it('renders one chip per item inside the summary list region', async () => {
      const { locator } = await render(FilterSummary, { inputs: { items: SUMMARY_ITEMS } });

      await expect.element(locator).toHaveAttribute('role', 'region');
      await expect.element(locator).toHaveAttribute('aria-label', 'Filtri selezionati');
      await expect.element(locator.getByTestId('filter-summary-list')).toBeVisible();
      await expect.element(locator.getByText('Milano')).toBeInTheDocument();
      await expect.element(locator.getByText('Aperto')).toBeInTheDocument();
      await expect
        .element(locator.getByRole('button', { name: 'Rimuovi Milano' }))
        .toBeInTheDocument();
      await expect
        .element(locator.getByRole('button', { name: 'Rimuovi Aperto' }))
        .toBeInTheDocument();
      expect(locator.getByRole('button', { name: /^Rimuovi / }).elements()).toHaveLength(2);
      await expect
        .element(locator.getByTestId('filter-summary-status'))
        .toHaveTextContent('2 filtri selezionati');
      await expect.element(locator.getByRole('status')).toHaveTextContent('2 filtri selezionati');
    });

    it('emits itemRemove with the removed item when a chip remove button is clicked', async () => {
      const itemRemoveSpy = vi.fn<(item: FilterSummaryItem) => void>();
      const { locator } = await render(FilterSummary, {
        inputs: { items: SUMMARY_ITEMS },
        outputs: { itemRemove: itemRemoveSpy }
      });

      await locator.getByRole('button', { name: 'Rimuovi Aperto' }).click();

      expect(itemRemoveSpy).toHaveBeenCalledOnce();
      expect(itemRemoveSpy).toHaveBeenCalledWith(SUMMARY_ITEMS[1]);
    });

    it('keeps the host rendered, hides the chip list and announces the empty state', async () => {
      const { locator } = await render(FilterSummary);

      await expect.element(locator).toHaveAttribute('data-empty', '');
      // ESC-001 (docs/adr/0011-filter-shells-and-table-integration.md): the host stays rendered
      // for the persistent role="status" count; `hidden` moved to the chip list.
      await expect.element(locator).not.toHaveAttribute('hidden');
      await expect
        .element(locator.getByTestId('filter-summary-list'))
        .toHaveAttribute('hidden', '');
      await expect
        .element(locator.getByTestId('filter-summary-status'))
        .toHaveTextContent('Nessun filtro selezionato');
      await expect
        .element(locator.getByRole('status'))
        .toHaveTextContent('Nessun filtro selezionato');
    });
  });
});

describe(FilterDrawer, () => {
  describe('seam 2: drawer geometry, scroll and animation', () => {
    it('covers the viewport with the modal overlay tinted with the overlay background token', async () => {
      await openDrawer();

      const overlay = page.getByTestId('filter-drawer-overlay');
      await expect.element(overlay).toBeInTheDocument();
      await expect.element(page.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');

      const element = overlay.element();
      const style = getComputedStyle(element);

      expect(style.top).toBe('0px');
      expect(style.right).toBe('0px');
      expect(style.bottom).toBe('0px');
      expect(style.left).toBe('0px');
      expect(style.backgroundColor).toBe(
        resolvedTokenValue('--drgn-filter-overlay-background', 'background-color')
      );

      const rect = element.getBoundingClientRect();
      expect(rect.width).toBeCloseTo(document.documentElement.clientWidth, 0);
      expect(rect.height).toBeCloseTo(document.documentElement.clientHeight, 0);
    });

    it('sizes the desktop panel to the contract inline size and the full overlay height', async () => {
      await openDrawer();

      const overlay = page.getByTestId('filter-drawer-overlay');
      const panel = page.getByTestId('filter-drawer-panel');
      await expect.element(panel).toBeInTheDocument();

      const overlayRect = overlay.element().getBoundingClientRect();
      const panelRect = panel.element().getBoundingClientRect();

      expect(getComputedStyle(panel.element()).maxWidth).toBe('100%');
      expect(panelRect.height).toBeCloseTo(overlayRect.height, 0);
      expect(panelRect.width).toBeCloseTo(Math.min(935, overlayRect.width), 0);
    });

    it('fills the whole viewport with the mobile panel', async () => {
      await openDrawer({ layout: 'mobile' });

      const overlay = page.getByTestId('filter-drawer-overlay');
      const panel = page.getByTestId('filter-drawer-panel');
      await expect.element(panel).toBeInTheDocument();

      const overlayRect = overlay.element().getBoundingClientRect();
      const panelRect = panel.element().getBoundingClientRect();

      expect(panelRect.width).toBeCloseTo(overlayRect.width, 0);
      expect(panelRect.height).toBeCloseTo(overlayRect.height, 0);
      expect(panelRect.width).toBeCloseTo(document.documentElement.clientWidth, 0);
      expect(panelRect.height).toBeCloseTo(document.documentElement.clientHeight, 0);
    });

    it('keeps the drawer panel a clipped zero-padding container', async () => {
      await openDrawer();

      const panel = page.getByTestId('filter-drawer-panel');
      await expect.element(panel).toBeInTheDocument();

      const style = getComputedStyle(panel.element());
      expect(style.overflow).toBe('hidden');
      expect(style.paddingBlock).toBe('0px');
      expect(style.paddingInline).toBe('0px');
    });

    it('keeps the header and the footer fixed while the body scrolls and projects the actions footer', async () => {
      await openDrawer();

      const header = page.getByTestId('filter-drawer-header');
      const body = page.getByTestId('filter-drawer-body');
      const footer = page.getByTestId('filter-drawer-footer');
      const title = page.getByTestId('filter-drawer-title');
      const close = page.getByTestId('filter-drawer-close');
      const projected = page.getByTestId('drawer-projected');
      const reset = page.getByTestId('filter-actions-reset');
      const apply = page.getByTestId('filter-actions-apply');

      await expect.element(header).toBeInTheDocument();
      await expect.element(body).toBeInTheDocument();
      await expect.element(footer).toBeInTheDocument();

      const headerStyle = getComputedStyle(header.element());
      expect(headerStyle.flexShrink).toBe('0');
      expect(header.element().contains(title.element())).toBe(true);
      expect(header.element().contains(close.element())).toBe(true);

      const bodyStyle = getComputedStyle(body.element());
      expect(bodyStyle.flexGrow).toBe('1');
      expect(bodyStyle.flexShrink).toBe('1');
      expect(bodyStyle.flexBasis).toBe('auto');
      expect(bodyStyle.minBlockSize).toBe('0px');
      expect(bodyStyle.overflowY).toBe('auto');
      expect(body.element().contains(projected.element())).toBe(true);

      const footerStyle = getComputedStyle(footer.element());
      expect(footerStyle.flexShrink).toBe('0');
      expect(footerStyle.boxShadow).toBe(
        resolvedTokenValue('--drgn-filter-drawer-shadow', 'box-shadow')
      );
      expect(footer.element().contains(reset.element())).toBe(true);
      expect(footer.element().contains(apply.element())).toBe(true);

      const panelRect = page.getByTestId('filter-drawer-panel').element().getBoundingClientRect();
      const footerRect = footer.element().getBoundingClientRect();
      expect(footerRect.bottom).toBeCloseTo(panelRect.bottom, 0);
    });

    it('declares the auto main-axis margin that anchors the actions footer', () => {
      const footerRule = ruleBlocks(firstRaw(filterDrawerPanelCss)).find(
        block => block.includes('.filter-drawer-footer') && block.includes('margin-block-start')
      );

      // The rendered value of an auto flex margin resolves to its used length (0px while the
      // body grows into the free space), so the declaration itself is the observable contract.
      expect(footerRule).toBeDefined();
      expect(footerRule).toContain('margin-block-start: auto');
    });

    it('animates the drawer panel from right to left on enter and back on exit', () => {
      const css = firstRaw(filterDrawerCss) + firstRaw(filterDrawerPanelCss);
      const blocks = ruleBlocks(css);

      expect(css).toContain('translateX(100%)');
      expect(css).toContain('translateX(0)');
      expect(css).toContain('--drgn-motion-easing-exit');

      const enterRules = blocks.filter(block => block.includes('[data-enter]'));
      const exitRules = blocks.filter(block => block.includes('[data-exit]'));

      expect(enterRules.some(block => /animation|translateX/.test(block))).toBe(true);
      expect(exitRules.some(block => /animation|translateX/.test(block))).toBe(true);
    });
  });

  describe('portaled drawer dialog', () => {
    it('opens a modal dialog with the title, the projected body and the close button', async () => {
      const { locator } = await mountDrawer();

      expect(page.getByRole('dialog').elements()).toHaveLength(0);

      await locator.getByRole('button', { name: 'Apri i filtri' }).click();

      await expect.element(page.getByRole('dialog', { name: 'Filtri' })).toBeInTheDocument();
      await expect.element(page.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
      await expect.element(page.getByTestId('filter-drawer-overlay')).toBeInTheDocument();
      await expect.element(page.getByTestId('filter-drawer-panel')).toBeInTheDocument();
      await expect.element(page.getByTestId('filter-drawer-title')).toHaveTextContent('Filtri');
      const body = page.getByTestId('filter-drawer-body');
      const projected = page.getByTestId('drawer-projected');
      await expect.element(projected).toHaveTextContent('Contenuto dei filtri');
      expect(body.element().contains(projected.element())).toBe(true);
      await expect.element(page.getByTestId('filter-drawer-close')).toBeInTheDocument();
      await expect.element(page.getByRole('button', { name: 'Chiudi' })).toBeInTheDocument();
    });

    it('closes from the close button and writes open back to false', async () => {
      const { locator } = await mountDrawer();
      await locator.getByRole('button', { name: 'Apri i filtri' }).click();
      await expect.element(page.getByRole('dialog')).toBeInTheDocument();
      await expect.element(locator.getByTestId('drawer-open')).toHaveTextContent('true');

      await page.getByRole('button', { name: 'Chiudi' }).click();

      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
      await expect.element(locator.getByTestId('drawer-open')).toHaveTextContent('false');
    });

    it('closes on Escape and writes open back to false', async () => {
      const { locator } = await mountDrawer();
      await locator.getByRole('button', { name: 'Apri i filtri' }).click();
      await expect.element(page.getByRole('dialog')).toBeInTheDocument();
      const dialogElement = page.getByRole('dialog').element();
      await expect.poll(() => dialogElement.contains(document.activeElement)).toBe(true);

      await userEvent.keyboard('{Escape}');

      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
      await expect.element(locator.getByTestId('drawer-open')).toHaveTextContent('false');
    });

    it('closes the active dialog when the host is destroyed', async () => {
      const { locator, fixture } = await mountDrawer();
      await locator.getByRole('button', { name: 'Apri i filtri' }).click();
      await expect.element(page.getByRole('dialog')).toBeInTheDocument();

      fixture.destroy();

      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    });

    it('uses the custom title and close button label', async () => {
      const { locator } = await mountDrawer({
        title: 'Filtri avanzati',
        closeButtonLabel: 'Annulla'
      });

      await locator.getByRole('button', { name: 'Apri i filtri' }).click();

      await expect
        .element(page.getByRole('dialog', { name: 'Filtri avanzati' }))
        .toBeInTheDocument();
      await expect.element(page.getByRole('button', { name: 'Annulla' })).toBeInTheDocument();
    });

    it('moves focus into the dialog when it opens', async () => {
      const { locator } = await mountDrawer();
      const dialog = page.getByRole('dialog');

      await locator.getByRole('button', { name: 'Apri i filtri' }).click();

      await expect.element(dialog).toBeInTheDocument();
      const dialogElement = dialog.element();
      await expect.poll(() => dialogElement.contains(document.activeElement)).toBe(true);
    });

    it('keeps activeElement inside the dialog while tabbing (WCAG 2.1.1)', async () => {
      const { locator } = await mountDrawer();
      const dialog = page.getByRole('dialog');

      await locator.getByRole('button', { name: 'Apri i filtri' }).click();
      await expect.element(dialog).toBeInTheDocument();
      const dialogElement = dialog.element();
      await expect.poll(() => dialogElement.contains(document.activeElement)).toBe(true);

      await userEvent.tab();
      expect(dialogElement.contains(document.activeElement)).toBe(true);
      await userEvent.tab();
      expect(dialogElement.contains(document.activeElement)).toBe(true);
      await userEvent.tab();
      expect(dialogElement.contains(document.activeElement)).toBe(true);
      await userEvent.tab();
      expect(dialogElement.contains(document.activeElement)).toBe(true);
      await userEvent.tab();
      expect(dialogElement.contains(document.activeElement)).toBe(true);
      await userEvent.tab();
      expect(dialogElement.contains(document.activeElement)).toBe(true);
    });

    it('restores focus to the opener button after the drawer closes (WCAG 2.4.3)', async () => {
      const { locator } = await mountDrawer();
      const opener = locator.getByRole('button', { name: 'Apri i filtri' });

      await opener.click();
      await expect.element(page.getByRole('dialog')).toBeInTheDocument();

      await page.getByRole('button', { name: 'Chiudi' }).click();
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();

      await expect.element(opener).toHaveFocus();
    });
  });
});

describe(FilterSectionTitle, () => {
  describe('seam 3: section title info popover', () => {
    it('renders the section title text without an info trigger when no popover content is given', async () => {
      const { locator } = await render(FilterSectionTitle, { inputs: { title: 'Anagrafica' } });

      await expect.element(locator).toHaveClass('drgn-filter-section-title');
      await expect
        .element(locator.getByTestId('filter-section-title-text'))
        .toHaveTextContent('Anagrafica');
      expect(locator.getByTestId('filter-section-info-trigger').elements()).toHaveLength(0);
      expect(page.getByTestId('filter-section-popover').elements()).toHaveLength(0);
    });

    it('renders the info trigger with the default accessible name when a popover title is given', async () => {
      const { locator } = await render(FilterSectionTitle, {
        inputs: { title: 'Anagrafica', popoverTitle: 'Dati anagrafici' }
      });

      await expect
        .element(locator.getByRole('button', { name: 'Informazioni sulla sezione' }))
        .toBeVisible();
      await expect.element(locator.getByTestId('filter-section-info-trigger')).toBeVisible();
      expect(page.getByTestId('filter-section-popover').elements()).toHaveLength(0);
    });

    it('renders the info trigger from popoverDescription alone and honours a custom infoButtonLabel', async () => {
      const { locator } = await render(FilterSectionTitle, {
        inputs: {
          title: 'Anagrafica',
          popoverDescription: 'Modifica i dati della pratica',
          infoButtonLabel: 'Dettagli della sezione'
        }
      });

      await expect
        .element(locator.getByRole('button', { name: 'Dettagli della sezione' }))
        .toBeVisible();
    });

    it('opens the portaled popover with the title and the description on trigger click', async () => {
      const { locator } = await render(FilterSectionTitle, {
        inputs: {
          title: 'Anagrafica',
          popoverTitle: 'Dati anagrafici',
          popoverDescription: 'Modifica i dati della pratica'
        }
      });

      await locator.getByRole('button', { name: 'Informazioni sulla sezione' }).click();

      await expect.element(page.getByTestId('filter-section-popover')).toBeVisible();
      await expect
        .element(page.getByTestId('filter-section-popover-title'))
        .toHaveTextContent('Dati anagrafici');
      await expect
        .element(page.getByTestId('filter-section-popover-description'))
        .toHaveTextContent('Modifica i dati della pratica');
    });

    it('shows only the description in the popover when no popover title is given', async () => {
      const { locator } = await render(FilterSectionTitle, {
        inputs: {
          title: 'Anagrafica',
          popoverDescription: 'Modifica i dati della pratica'
        }
      });

      await locator.getByRole('button', { name: 'Informazioni sulla sezione' }).click();

      await expect.element(page.getByTestId('filter-section-popover')).toBeVisible();
      await expect
        .element(page.getByTestId('filter-section-popover-description'))
        .toHaveTextContent('Modifica i dati della pratica');
      expect(page.getByTestId('filter-section-popover-title').elements()).toHaveLength(0);
    });

    it('closes the popover on Escape and keeps the trigger available', async () => {
      const { locator } = await render(FilterSectionTitle, {
        inputs: { title: 'Anagrafica', popoverTitle: 'Dati anagrafici' }
      });
      const trigger = locator.getByRole('button', { name: 'Informazioni sulla sezione' });

      await trigger.click();
      await expect.element(page.getByTestId('filter-section-popover')).toBeVisible();

      await userEvent.keyboard('{Escape}');

      expect(page.getByTestId('filter-section-popover').elements()).toHaveLength(0);
      await expect.element(trigger).toBeVisible();
    });

    it('closes the popover on an outside click', async () => {
      const { locator } = await render(FilterSectionTitle, {
        inputs: { title: 'Anagrafica', popoverTitle: 'Dati anagrafici' }
      });

      await locator.getByRole('button', { name: 'Informazioni sulla sezione' }).click();
      await expect.element(page.getByTestId('filter-section-popover')).toBeVisible();

      await locator.getByTestId('filter-section-title-text').click();

      expect(page.getByTestId('filter-section-popover').elements()).toHaveLength(0);
    });
  });
});

describe(FilterChipGroup, () => {
  describe('seam 4: chip overflow variants', () => {
    it('exposes the projected chips as an unlabelled group with the wrap overflow by default', async () => {
      const { locator } = await render(ChipGroupHost);
      const group = locator.getByRole('group');

      await expect.element(group).toHaveLength(1);
      await expect.element(group).not.toHaveAttribute('aria-label');
      await expect.element(group).toHaveAttribute('data-overflow', 'wrap');

      const aperto = locator.getByRole('button', { name: 'Aperto' });
      const chiuso = locator.getByRole('button', { name: 'Chiuso' });
      await expect.element(aperto).toBeVisible();
      await expect.element(chiuso).toBeVisible();
      expect(group.element().contains(aperto.element())).toBe(true);
      expect(group.element().contains(chiuso.element())).toBe(true);
    });

    it('applies the ariaLabel to the group', async () => {
      const { locator } = await render(FilterChipGroup, {
        inputs: { ariaLabel: 'Stato della pratica' }
      });

      await expect.element(locator).toHaveAttribute('role', 'group');
      await expect.element(locator).toHaveAttribute('aria-label', 'Stato della pratica');
    });

    it('wraps the projected chips in the default overflow state', async () => {
      const { locator } = await render(FilterChipGroup);

      await expect.element(locator).toHaveAttribute('data-overflow', 'wrap');
      expect(getComputedStyle(locator.element()).flexWrap).toBe('wrap');
    });

    it('scrolls the projected chips horizontally without wrapping in the scroll state', async () => {
      const { locator } = await render(FilterChipGroup, { inputs: { overflow: 'scroll' } });
      const style = getComputedStyle(locator.element());

      await expect.element(locator).toHaveAttribute('data-overflow', 'scroll');
      expect(style.flexWrap).toBe('nowrap');
      expect(style.overflowX).toBe('auto');
    });
  });
});

describe(FilterSidebar, () => {
  describe('inline desktop region and mobile drawer', () => {
    it('renders the inline region with the title and the projected content on desktop', async () => {
      const { locator } = await mountSidebar();
      const sidebar = locator.getByRole('region', { name: 'Filtri' });

      await expect.element(page.getByTestId('filter-sidebar-inline')).toBeVisible();
      await expect.element(sidebar).toHaveAttribute('role', 'region');
      await expect.element(sidebar).toHaveAttribute('aria-label', 'Filtri');
      await expect.element(locator.getByTestId('filter-sidebar-title')).toHaveTextContent('Filtri');
      await expect
        .element(locator.getByTestId('filter-sidebar-body'))
        .toHaveTextContent('Contenuto dei filtri');
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    });

    it('applies the contracted theme to the desktop region and to the portaled drawer panel', async () => {
      const layout = signal<LayoutType>('desktop');
      const { locator } = await mountSidebar({ layout, theme: 'dark' });
      const sidebar = page.getByRole('region', { name: 'Filtri' });

      await expect.element(sidebar).toHaveAttribute('data-theme', 'dark');

      layout.set('mobile');
      await locator.getByRole('button', { name: 'Apri i filtri' }).click();

      await expect.element(page.getByRole('dialog', { name: 'Filtri' })).toBeInTheDocument();
      await expect
        .element(page.getByTestId('filter-drawer-panel'))
        .toHaveAttribute('data-theme', 'dark');
    });

    it('hides the inline body when the layout switches to mobile', async () => {
      const layout = signal<LayoutType>('desktop');
      const { locator } = await mountSidebar({ layout });
      await expect.element(page.getByTestId('filter-sidebar-inline')).toBeVisible();

      layout.set('mobile');

      await expect.element(locator.getByTestId('sidebar')).toHaveAttribute('data-layout', 'mobile');
      await expect.element(page.getByTestId('filter-sidebar-inline')).not.toBeVisible();
      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
      await expect.element(locator.getByTestId('sidebar-mobile-open')).toHaveTextContent('false');
    });

    it('opens the projected content inside the filter drawer when mobileOpen becomes true', async () => {
      const layout = signal<LayoutType>('desktop');
      const { locator } = await mountSidebar({ layout });
      await expect.element(page.getByTestId('filter-sidebar-inline')).toBeVisible();

      layout.set('mobile');
      await expect.element(page.getByTestId('filter-sidebar-inline')).not.toBeVisible();

      await locator.getByRole('button', { name: 'Apri i filtri' }).click();

      await expect.element(page.getByRole('dialog', { name: 'Filtri' })).toBeInTheDocument();
      await expect
        .element(page.getByTestId('filter-drawer-body'))
        .toHaveTextContent('Contenuto dei filtri');
      await expect.element(page.getByRole('button', { name: 'Chiudi' })).toBeInTheDocument();
    });

    it('closes the drawer from the close button and resets mobileOpen', async () => {
      const { locator } = await mountSidebar({
        layout: signal<LayoutType>('mobile')
      });

      await locator.getByRole('button', { name: 'Apri i filtri' }).click();
      await expect.element(page.getByRole('dialog')).toBeInTheDocument();

      await page.getByRole('button', { name: 'Chiudi' }).click();

      await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
      await expect.element(locator.getByTestId('sidebar-mobile-open')).toHaveTextContent('false');
    });
  });
});

describe('filter stories', () => {
  describe('seam 5: projects/dragone/ui/filter/src/filter.stories.ts', () => {
    it('exports the six TitleBar-driven stories and drops the standalone ones', () => {
      const source = firstRaw(filterStories);

      expect(source).toMatch(/export const HorizontalPanel\b/);
      expect(source).toMatch(/export const HorizontalWithTabs\b/);
      expect(source).toMatch(/export const DrawerDesktop\b/);
      expect(source).toMatch(/export const DrawerMobile\b/);
      expect(source).toMatch(/export const SidebarDesktop\b/);
      expect(source).toMatch(/export const SidebarMobile\b/);

      expect(source).not.toMatch(/export const Actions\b/);
      expect(source).not.toMatch(/export const ActionsDisabled\b/);
      expect(source).not.toMatch(/export const Summary\b/);
      expect(source).not.toMatch(/export const SummaryEmpty\b/);
      expect(source).not.toMatch(/export const PanelClosed\b/);
      expect(source).not.toMatch(/export const PanelBaseSurface\b/);
    });

    it('drives every story from a dedicated demo host component with signal state', () => {
      const source = firstRaw(filterStories);

      expect(source).toContain('signal(');
      expect(source).toContain('drgn-title-bar');
      expect(source).toContain('drgn-filter-panel');
      expect(source).toContain('surface="base"');
      expect(source).toContain('drgn-filter-drawer');
      expect(source).toContain('layout="mobile"');
      expect(source).toContain('drgn-filter-sidebar');
      expect(source).toContain('drgn-filter-section-title');
      expect(source).toContain('drgn-filter-chip-group');
      expect(source).toContain('drgn-filter-summary');
      expect(source).toContain('drgn-filter-actions');
      expect(source).toContain('drgn-tab-container');
    });

    it('guards every closed or hidden play assertion with a query locator and waitFor', () => {
      const source = firstRaw(filterStories);

      expect(source).toContain('waitFor');
      expectGuardedHiddenPlayAssertions(source);
    });
  });
});

describe('filter tokens', () => {
  describe('projects/dragone/ui/src/components.css', () => {
    it('declares every filter token with the contracted value', () => {
      const css = firstRaw(componentsCss);

      expect(css).toContain(
        '--drgn-filter-surface-subtle: var(--color-alias-background-color-primary-light-40);'
      );
      expect(css).toContain(
        '--drgn-filter-surface-base: var(--color-alias-background-color-primary-light-0);'
      );
      expect(css).toContain(
        '--drgn-filter-title-color: var(--color-alias-text-color-secondary-dark-100);'
      );
      expect(css).toContain(
        '--drgn-filter-divider-color: var(--color-alias-background-color-primary-light-50);'
      );
      expect(css).toContain(
        '--drgn-filter-overlay-background: var(--color-alias-overlay-15-secondary-100);'
      );
      expect(css).toContain('--drgn-filter-overlay-z-index: 1000;');
      expect(css).toContain('--drgn-filter-drawer-shadow: var(--elevation-elevation-01);');
      expect(css).toContain('--drgn-filter-drawer-desktop-inline-size: 935px;');
      expect(css).toContain('--drgn-filter-drawer-mobile-inline-size: 100%;');
      expect(css).toContain('--drgn-filter-drawer-padding-block: 24px;');
      expect(css).toContain('--drgn-filter-drawer-desktop-padding-inline: 32px;');
      expect(css).toContain('--drgn-filter-drawer-mobile-padding-inline: 16px;');
      expect(css).toContain('--drgn-filter-panel-desktop-padding-inline: 24px;');
      expect(css).toContain('--drgn-filter-panel-mobile-padding-inline: 8px;');
      expect(css).toContain('--drgn-filter-panel-padding-block: 16px;');
      expect(css).toContain('--drgn-filter-sidebar-inline-size: 272px;');
      expect(css).toContain('--drgn-filter-sidebar-padding-inline: 16px;');
      expect(css).toContain('--drgn-filter-sidebar-header-padding-block: 22px;');
      expect(css).toContain(
        '--drgn-filter-section-title-font-size: var(--typography-alias-p-lg-size-05);'
      );
      expect(css).toContain(
        '--drgn-filter-section-title-line-height: var(--typography-alias-p-lg-line-height-05);'
      );
      expect(css).toContain('--drgn-filter-section-title-gap: 8px;');
      expect(css).toContain('--drgn-filter-popover-max-inline-size: 280px;');
      expect(css).toContain('--drgn-filter-popover-padding: 16px;');
      expect(css).toContain('--drgn-filter-popover-radius: 8px;');
    });
  });
});

const readAdr = (): string => {
  const source = Object.values(adrDocuments)[0];
  expect(source).toBeDefined();
  return source ?? '';
};

describe('filter ADR', () => {
  describe('seam 6: docs/adr/0011-filter-shells-and-table-integration.md', () => {
    it('documents the filter topologies and the future table integration seam', () => {
      const adr = readAdr();

      expect(adr).toContain('@dragone/ui/filter');
      expect(adr).toContain('@dragone/ui/table');
    });

    it('references the resetFilters output and no longer the removed reset output', () => {
      const adr = readAdr();

      expect(adr).toContain('(resetFilters)');
      expect(adr).not.toContain('(reset)');
    });

    it('assigns open, defaultOpen and openChange to FilterPanel in the Consequences', () => {
      const consequences = readAdr()
        .split(/^##\s+Consequences\s*$/m)[1]
        ?.split(/^##\s+/m)[0];

      expect(consequences).toBeDefined();
      expect(consequences).toContain('FilterPanel');
      expect(consequences).toContain('defaultOpen');
      expect(consequences).toContain('openChange');
    });

    it('documents FilterSectionTitle with its NgpPopover next to the shells', () => {
      const adr = readAdr();

      expect(adr).toContain('FilterSectionTitle');
      expect(adr).toContain('NgpPopover');
    });

    it('documents the FilterChipGroup wrap and scroll overflow values', () => {
      const adr = readAdr();

      expect(adr).toContain('FilterChipGroup');
      expect(adr).toContain("'wrap' | 'scroll'");
    });

    it('leaves no stray pnpm-lock.yaml under projects/dragone/ui', () => {
      expect(Object.keys(strayLibraryLocks)).toHaveLength(0);
    });
  });
});

describe('contract seam 1: desktop drawer body grid', () => {
  it('lays the drawer body out as a max-content grid that clips horizontal overflow', async () => {
    await openChipDrawer();

    const body = page.getByTestId('filter-drawer-body');
    await expect.element(body).toBeInTheDocument();

    const style = getComputedStyle(body.element());
    expect(style.display).toBe('grid');
    expect(style.gridAutoRows).toBe('max-content');
    expect(style.alignContent).toBe('start');
    expect(style.overflowY).toBe('auto');
    expect(style.overflowX).toBe('hidden');
  });
});

describe('contract seam 8: chip squashing coverage', () => {
  it('keeps a projected drgn-filter-chip-group unshrunk inside the drawer body', async () => {
    await openChipDrawer();

    const group = page.getByRole('group', { name: 'Stato' });
    await expect.element(group).toBeInTheDocument();

    const groupElement = group.element();
    expect(getComputedStyle(groupElement).flexShrink).toBe('0');
    expect(groupElement.offsetHeight).toBeGreaterThan(0);

    const chip = page.getByRole('button', { name: 'Sospeso' });
    await expect.element(chip).toBeInTheDocument();
    expect(chip.element().offsetHeight).toBeGreaterThan(0);

    const bodyStyle = getComputedStyle(page.getByTestId('filter-drawer-body').element());
    expect(bodyStyle.display).toBe('grid');
    expect(bodyStyle.gridAutoRows).toBe('max-content');
  });
});

describe('contract seam 2: inline panel body grid', () => {
  it('lays the panel body out as a max-content grid with the contracted block gap', async () => {
    const { locator } = await render(PanelHost, { inputs: { open: true } });
    const body = locator.getByTestId('filter-panel-body');
    await expect.element(body).toBeVisible();

    const style = getComputedStyle(body.element());
    expect(style.display).toBe('grid');
    expect(style.gridAutoRows).toBe('max-content');
    expect(style.alignContent).toBe('start');
    expect(style.overflowX).toBe('hidden');
    expect(style.rowGap).toBe(resolvedTokenValue('--drgn-filter-panel-padding-block', 'row-gap'));
  });
});

describe('contract seam 3: chip group no-shrink sizing', () => {
  it('declares the no-shrink host sizing and the thin scrollbar on the scroll overflow', () => {
    const blocks = ruleBlocks(firstRaw(filterChipGroupCss));
    const hostRule = blocks.find(block => block.includes(':host {'));

    expect(hostRule).toContain('flex-shrink: 0');
    expect(hostRule).toContain('max-inline-size: 100%');
    expect(hostRule).toContain('min-inline-size: 0');

    const scrollRule = blocks.find(block => block.includes("[data-overflow='scroll']"));

    expect(scrollRule).toContain('flex-wrap: nowrap');
    expect(scrollRule).toContain('overflow-x: auto');
    expect(scrollRule).toContain('scrollbar-width: thin');
  });

  it('resolves flex-shrink 0 on the rendered chip group host', async () => {
    const { locator } = await render(FilterChipGroup);

    expect(getComputedStyle(locator.element()).flexShrink).toBe('0');
  });
});

describe('contract seam 4: chip-selected no-shrink sizing', () => {
  it('declares flex-shrink 0 and nowrap on the chip host rule', () => {
    const hostRule = ruleBlocks(firstRaw(chipSelectedCss)).find(block => block.includes(':host {'));

    expect(hostRule).toContain('flex-shrink: 0');
    expect(hostRule).toContain('white-space: nowrap');
  });

  it('keeps a projected chip unshrunk and unwrapped inside the chip group', async () => {
    const { locator } = await render(ChipGroupHost);
    const chip = locator.getByRole('button', { name: 'Aperto' });
    const style = getComputedStyle(chip.element());

    expect(style.flexShrink).toBe('0');
    expect(style.whiteSpace).toBe('nowrap');
    expect(chip.element().offsetHeight).toBeGreaterThan(0);
  });
});

describe('contract seam 5: section title, actions and summary no-shrink sizing', () => {
  it('declares flex-shrink 0 and max-inline-size 100% on each host rule', () => {
    const sectionTitleRule = ruleBlocks(firstRaw(filterSectionTitleCss)).find(block =>
      block.includes(':host {')
    );
    const actionsRule = ruleBlocks(firstRaw(filterActionsCss)).find(block =>
      block.includes(':host {')
    );
    const summaryRule = ruleBlocks(firstRaw(filterSummaryCss)).find(block =>
      block.includes(':host {')
    );

    expect(sectionTitleRule).toContain('flex-shrink: 0');
    expect(sectionTitleRule).toContain('max-inline-size: 100%');
    expect(actionsRule).toContain('flex-shrink: 0');
    expect(actionsRule).toContain('max-inline-size: 100%');
    expect(summaryRule).toContain('flex-shrink: 0');
    expect(summaryRule).toContain('max-inline-size: 100%');
  });

  it('resolves flex-shrink 0 on the rendered section title host', async () => {
    const { locator } = await render(FilterSectionTitle, { inputs: { title: 'Anagrafica' } });

    expect(getComputedStyle(locator.element()).flexShrink).toBe('0');
  });

  it('resolves flex-shrink 0 on the rendered actions host', async () => {
    const { locator } = await render(FilterActions);

    expect(getComputedStyle(locator.element()).flexShrink).toBe('0');
  });

  it('resolves flex-shrink 0 on the rendered summary host', async () => {
    const { locator } = await render(FilterSummary, { inputs: { items: SUMMARY_ITEMS } });

    expect(getComputedStyle(locator.element()).flexShrink).toBe('0');
  });
});

describe('contract seam 6: story shell width', () => {
  it('pins every demo host to the contracted shell width', () => {
    expect.assertions(18);

    const source = firstRaw(filterStories);

    expectDemoShellWidth(source, 'drgn-filter-horizontal-panel-demo');
    expectDemoShellWidth(source, 'drgn-filter-horizontal-with-tabs-demo');
    expectDemoShellWidth(source, 'drgn-filter-drawer-desktop-demo');
    expectDemoShellWidth(source, 'drgn-filter-drawer-mobile-demo');
    expectDemoShellWidth(source, 'drgn-filter-sidebar-desktop-demo');
    expectDemoShellWidth(source, 'drgn-filter-sidebar-mobile-demo');
  });
});

describe('stories: mobile viewport assertions', () => {
  it('tolerates scrollbars in the mobile viewport assertions', () => {
    const source = firstRaw(filterStories);

    expect(source).toContain('toBeGreaterThanOrEqual(document.documentElement.clientWidth)');
    expect(source).toContain('toBeGreaterThanOrEqual(document.documentElement.clientHeight)');
    expect(source).not.toMatch(/toBeCloseTo\(document\.documentElement\.client/);
  });
});

describe('contract seam 0: mirrored Storybook drawer interactions', () => {
  describe('DrawerDesktop play', () => {
    it('starts with the drawer closed', async () => {
      const { locator } = await mountDrawerDesktopStory();

      await expect.element(locator.getByRole('button', { name: 'Filtri' })).toBeVisible();
      await expect.element(page.getByTestId('filter-drawer-panel')).not.toBeInTheDocument();
      await expect.element(page.getByTestId('filter-drawer-footer')).not.toBeInTheDocument();
    });

    it('opens the portaled panel from the TitleBar action', async () => {
      const { locator } = await mountDrawerDesktopStory();

      await locator.getByRole('button', { name: 'Filtri' }).click();

      await expect.element(page.getByTestId('filter-drawer-panel')).toBeVisible();
      await expect.element(page.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
      await expect.element(page.getByRole('group', { name: 'Stato' })).toBeVisible();
      await expect.element(page.getByRole('group', { name: 'Città' })).toBeVisible();
    });

    it('opens the section info popover with its title', async () => {
      await openDrawerDesktopStory();

      await openSectionPopover();

      await expect
        .element(page.getByTestId('filter-section-popover-title'))
        .toHaveTextContent('Dati anagrafici');
    });

    it('closes only the section popover on Escape and keeps the drawer open', async () => {
      await openDrawerDesktopStory();
      await openSectionPopover();

      await userEvent.keyboard('{Escape}');

      await expect.element(page.getByTestId('filter-section-popover')).not.toBeInTheDocument();
      await expect.element(page.getByTestId('filter-drawer-panel')).toBeVisible();
      await expect.element(page.getByTestId('filter-drawer-body')).toBeVisible();
    });

    it('anchors the apply and reset buttons in the drawer footer', async () => {
      await openDrawerDesktopStory();

      const body = page.getByTestId('filter-drawer-body');
      expect(getComputedStyle(body.element()).overflowY).toBe('auto');

      const footer = page.getByTestId('filter-drawer-footer');
      const apply = page.getByRole('button', { name: 'Applica filtri' });
      const reset = page.getByRole('button', { name: 'Elimina filtri' });

      await expect.element(apply).toBeVisible();
      await expect.element(reset).toBeVisible();
      expect(footer.element().contains(apply.element())).toBe(true);
      expect(footer.element().contains(reset.element())).toBe(true);
    });

    it('closes the drawer from the close button', async () => {
      const { locator } = await openDrawerDesktopStory();

      await page.getByRole('button', { name: 'Chiudi' }).click();

      await expect.element(page.getByTestId('filter-drawer-panel')).not.toBeInTheDocument();
      await expect.element(locator.getByRole('button', { name: 'Filtri' })).toBeVisible();
    });
  });

  describe('DrawerMobile play', () => {
    it('opens the full-viewport panel from the TitleBar action', async () => {
      const { locator } = await mountDrawerMobileStory();

      await locator.getByRole('button', { name: 'Filtri' }).click();

      await expect.element(page.getByTestId('filter-drawer-panel')).toBeVisible();

      const rect = page.getByTestId('filter-drawer-panel').element().getBoundingClientRect();
      expect(rect.width).toBeGreaterThanOrEqual(document.documentElement.clientWidth);
      expect(rect.height).toBeGreaterThanOrEqual(document.documentElement.clientHeight);
    });

    it('closes the mobile panel from the close button', async () => {
      const { locator } = await mountDrawerMobileStory();
      await locator.getByRole('button', { name: 'Filtri' }).click();
      await expect.element(page.getByTestId('filter-drawer-panel')).toBeVisible();

      await page.getByRole('button', { name: 'Chiudi' }).click();

      await expect.element(page.getByTestId('filter-drawer-panel')).not.toBeInTheDocument();
      await expect.element(locator.getByRole('button', { name: 'Filtri' })).toBeVisible();
    });
  });

  describe('SidebarMobile play', () => {
    it('starts without an inline region or a drawer panel', async () => {
      const { locator } = await mountSidebarMobileStory();

      await expect.element(locator.getByRole('button', { name: 'Filtri' })).toBeVisible();
      await expect.element(page.getByRole('region', { name: 'Filtri' })).not.toBeInTheDocument();
      await expect.element(page.getByTestId('filter-drawer-panel')).not.toBeInTheDocument();
    });

    it('opens the projected content in the drawer from the TitleBar action', async () => {
      const { locator } = await mountSidebarMobileStory();

      await locator.getByRole('button', { name: 'Filtri' }).click();

      await expect.element(page.getByTestId('filter-drawer-panel')).toBeVisible();
      await expect.element(page.getByText('Contenuto dei filtri')).toBeVisible();
    });

    it('closes the drawer from the close button', async () => {
      const { locator } = await mountSidebarMobileStory();
      await locator.getByRole('button', { name: 'Filtri' }).click();
      await expect.element(page.getByTestId('filter-drawer-panel')).toBeVisible();

      await page.getByRole('button', { name: 'Chiudi' }).click();

      await expect.element(page.getByTestId('filter-drawer-panel')).not.toBeInTheDocument();
      await expect.element(locator.getByRole('button', { name: 'Filtri' })).toBeVisible();
    });
  });
});

describe('contract seam 4: TemplateRef footer projection', () => {
  it('renders the actions TemplateRef passed to the drawer panel inside the footer', async () => {
    const { locator } = await render(DrawerPanelActionsHost);
    await closeOpenDialogs();

    await locator.getByRole('button', { name: 'Apri il pannello' }).click();

    await expect.element(page.getByRole('dialog')).toBeInTheDocument();

    const apply = page.getByRole('button', { name: 'Applica filtri' });
    const reset = page.getByRole('button', { name: 'Elimina filtri' });

    await expect.element(apply).toBeVisible();
    await expect.element(reset).toBeVisible();

    const footer = page.getByTestId('filter-drawer-footer');
    await expect.element(footer).toBeInTheDocument();
    expect(footer.element().contains(apply.element())).toBe(true);
    expect(footer.element().contains(reset.element())).toBe(true);

    const body = page.getByTestId('filter-drawer-body');
    const projected = page.getByTestId('panel-projected-body');
    await expect.element(projected).toBeVisible();
    expect(body.element().contains(projected.element())).toBe(true);
  });

  it('renders an empty footer when the drawer projects no actions', async () => {
    const { locator } = await render(DrawerWithoutActionsHost);
    await closeOpenDialogs();

    await locator.getByRole('button', { name: 'Apri i filtri' }).click();

    await expect.element(page.getByTestId('filter-drawer-panel')).toBeVisible();

    const footer = page.getByTestId('filter-drawer-footer');
    await expect.element(footer).toBeInTheDocument();
    expect(footer.element().childElementCount).toBe(0);

    const body = page.getByTestId('filter-drawer-body');
    const projected = page.getByTestId('drawer-body-only');
    await expect.element(projected).toBeVisible();
    expect(body.element().contains(projected.element())).toBe(true);
  });
});

describe('filter contract seam 0: stories without data-testid queries', () => {
  it('never queries the Storybook DOM by data-testid', () => {
    const source = firstRaw(filterStories);

    expect(source).not.toMatch(/\.(get|query|find)ByTestId\(/);
  });
});

describe('filter contract seam 1: role, name and text play queries', () => {
  it('asserts the drawer state through the dialog role', () => {
    expect.assertions(2);
    const source = firstRaw(filterStories);

    expectFlatSourceContains(
      source,
      "waitFor(() => expect(screen.getByRole('dialog', { name: 'Filtri' })).toBeVisible())"
    );
    expectFlatSourceContains(
      source,
      "waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())"
    );
  });

  it('asserts the popover state through its title text', () => {
    expect.assertions(2);
    const source = firstRaw(filterStories);

    expectFlatSourceContains(
      source,
      "waitFor(() => expect(screen.getByText('Dati anagrafici')).toBeVisible())"
    );
    expectFlatSourceContains(
      source,
      "waitFor(() => expect(screen.queryByText('Dati anagrafici')).toBeNull())"
    );
  });

  it('asserts the panel state through the projected content', () => {
    const source = firstRaw(filterStories);

    expect(source).not.toContain('filter-panel-content');
    expectFlatSourceContains(source, "canvas.getByRole('button', { name: 'Applica filtri' })");
    expectFlatSourceContains(source, "canvas.getByRole('tablist')");
  });

  it('reads the scrollable drawer body from the dialog element', () => {
    expect.assertions(2);
    const source = firstRaw(filterStories);

    expectFlatSourceContains(source, "dialog.querySelector('.filter-drawer-body')");
    expectFlatSourceContains(source, "expect(getComputedStyle(body).overflowY).toBe('auto')");
  });

  it('reads the apply status from its text', () => {
    const source = firstRaw(filterStories);

    expect(source).toContain('data-testid="apply-status"');
    expectFlatSourceContains(source, "canvas.getByText('Applicati')");
  });
});

describe('filter contract seam 3: waitFor-guarded play assertions', () => {
  it('never asserts visibility on a query locator', () => {
    const source = firstRaw(filterStories);

    expect(source).not.toMatch(/queryBy\w+\([^)]*\)\s*\)\s*\.toBeVisible\(\)/);
  });

  it('guards every presence assertion with waitFor', () => {
    const source = firstRaw(filterStories);

    expect(source).toContain('.toBeVisible()');
    expectGuardedPresenceAssertions(source);
  });

  it('keeps the dialog open when Escape closes only the section popover', () => {
    const source = firstRaw(filterStories);
    const escapeStart = source.indexOf("step('closes the popover with Escape");
    expect(escapeStart).toBeGreaterThan(-1);

    const nextStep = source.indexOf('await step(', escapeStart + 1);
    const escapeStep = source.slice(escapeStart, nextStep === -1 ? undefined : nextStep);

    expectFlatSourceContains(escapeStep, "queryByText('Dati anagrafici')");
    expectFlatSourceContains(escapeStep, "getByRole('dialog', { name: 'Filtri' })");
  });
});

describe('filter contract seam 2 and 4: section popover anchoring regression', () => {
  it('computes position absolute on the portaled popover', async () => {
    const { locator } = await render(SectionTitleFlowHost);

    await locator.getByRole('button', { name: 'Informazioni sulla sezione' }).click();

    const popover = page.getByTestId('filter-section-popover');
    await expect.element(popover).toBeVisible();
    expect(getComputedStyle(popover.element()).position).toBe('absolute');
  });

  it('anchors the popover rect onto the info trigger rect', async () => {
    const { locator } = await render(SectionTitleFlowHost);
    const trigger = locator.getByRole('button', { name: 'Informazioni sulla sezione' });

    await trigger.click();

    const popover = page.getByTestId('filter-section-popover');
    await expect.element(popover).toBeVisible();

    const popoverRect = popover.element().getBoundingClientRect();
    const triggerRect = trigger.element().getBoundingClientRect();

    // floating-ui anchors the popover a few pixels away from its trigger (its offset): the
    // rects must meet inside that gap instead of drifting to the end of the document body.
    const anchoringGap = 8;
    expect(popoverRect.left).toBeLessThan(triggerRect.right);
    expect(triggerRect.left).toBeLessThan(popoverRect.right);
    expect(triggerRect.top).toBeLessThan(popoverRect.bottom);
    expect(popoverRect.top).toBeLessThan(triggerRect.bottom + anchoringGap);
  });
});
