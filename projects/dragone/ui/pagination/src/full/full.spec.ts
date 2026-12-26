import { Component, input, type WritableSignal, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { page } from 'vitest/browser';

import { Full } from './full';

@Component({
  imports: [Full],
  template: `
    <drgn-pagination-full
      [totalItems]="totalItems()"
      [disabled]="disabled()"
      [showPageSize]="showPageSize()"
      [showRange]="showRange()"
      [showPageJumper]="showPageJumper()"
      [showNav]="showNav()"
      [(page)]="currentPage"
      [(pageSize)]="currentPageSize"
    />
  `
})
class TestHost {
  readonly totalItems = input(100);
  readonly disabled = input(false);
  readonly showPageSize = input(true);
  readonly showRange = input(true);
  readonly showPageJumper = input(true);
  readonly showNav = input(true);
  readonly currentPage = signal(1);
  readonly currentPageSize = signal(10);
}

@Component({
  imports: [Full],
  template: `
    <div [style.inline-size.px]="width()">
      <drgn-pagination-full [totalItems]="100" />
    </div>
  `
})
class BoardHost {
  readonly width = input(1016);
}

type FullLocator = Awaited<ReturnType<typeof mountFull>>['locator'];

const mountFull = async () => {
  const totalItems = signal(100);
  const disabled = signal(false);
  const showPageSize = signal(true);
  const showRange = signal(true);
  const showPageJumper = signal(true);
  const showNav = signal(true);
  const { locator, componentClassInstance: host } = await render(TestHost, {
    inputs: { totalItems, disabled, showPageSize, showRange, showPageJumper, showNav }
  });

  return {
    locator,
    host,
    totalItems,
    disabled,
    showPageSize,
    showRange,
    showPageJumper,
    showNav
  };
};

const mountBoard = async (width: WritableSignal<number> = signal(1016)) => {
  const { locator } = await render(BoardHost, { inputs: { width } });

  return { locator, width };
};

const jumpToPage = async (locator: FullLocator, pageNumber: string): Promise<void> => {
  await locator.getByRole('combobox', { name: 'Vai a pagina' }).click();
  await page.getByRole('option', { name: pageNumber }).click();
};

const selectPageSize = async (locator: FullLocator, pageSize: string): Promise<void> => {
  await locator.getByRole('combobox', { name: 'Elementi per pagina:' }).click();
  await page.getByRole('option', { name: pageSize }).click();
};

const visibleDividerCount = (locator: FullLocator): number =>
  (locator.getByTestId('pagination-divider').elements() as HTMLElement[]).filter(divider =>
    divider.checkVisibility()
  ).length;

describe(Full, () => {
  it('renders the range, the page count and the page strip', async () => {
    const { locator } = await mountFull();

    await expect
      .element(locator.getByTestId('pagination-range'))
      .toHaveTextContent('1 - 10 di 100 Elementi');
    await expect
      .element(locator.getByTestId('pagination-page-count'))
      .toHaveTextContent('di 10 Pagine');
    await expect
      .element(locator.getByRole('navigation', { name: 'Paginazione' }))
      .toBeInTheDocument();
  });

  it('names the page-size select after its visible label', async () => {
    const { locator } = await mountFull();

    await expect
      .element(locator.getByRole('combobox', { name: 'Elementi per pagina:' }))
      .toBeInTheDocument();
    await expect
      .element(locator.getByRole('combobox', { name: 'Vai a pagina' }))
      .toBeInTheDocument();
  });

  it('leaves the numbered pages to the standalone strip', async () => {
    const { locator } = await mountFull();

    await expect.element(locator.getByRole('button', { name: 'Pagina precedente' })).toBeDisabled();
    await expect.element(locator.getByRole('button', { name: 'Pagina successiva' })).toBeEnabled();
    await expect.element(locator.getByRole('button', { name: 'Pagina 2' })).not.toBeInTheDocument();
    await expect
      .element(locator.getByRole('button', { name: 'Pagina 10' }))
      .not.toBeInTheDocument();
  });

  it('separates the range from the page jumper with a single rule', async () => {
    const { locator } = await mountFull();

    await expect.poll(() => locator.getByTestId('pagination-divider').elements()).toHaveLength(1);
    await expect.element(locator.getByTestId('pagination-divider')).toBeVisible();
  });

  it('drops the rule when nothing precedes the page jumper', async () => {
    const { locator, showPageSize, showRange } = await mountFull();

    await expect.element(locator.getByTestId('pagination-range')).toBeInTheDocument();
    await expect.element(locator.getByTestId('pagination-divider')).toBeVisible();

    showPageSize.set(false);
    showRange.set(false);

    await expect.element(locator.getByTestId('pagination-range')).not.toBeInTheDocument();
    await expect.poll(() => visibleDividerCount(locator)).toBe(0);
  });

  it('derives the page count from the total items and the page size', async () => {
    const { locator, totalItems } = await mountFull();

    totalItems.set(37);

    await expect
      .element(locator.getByTestId('pagination-page-count'))
      .toHaveTextContent('di 4 Pagine');
    await expect
      .element(locator.getByTestId('pagination-range'))
      .toHaveTextContent('1 - 10 di 37 Elementi');
  });

  it('moves the range with the current page', async () => {
    const { locator } = await mountFull();

    await locator.getByRole('button', { name: 'Pagina successiva' }).click();
    await locator.getByRole('button', { name: 'Pagina successiva' }).click();

    await expect
      .element(locator.getByTestId('pagination-range'))
      .toHaveTextContent('21 - 30 di 100 Elementi');
  });

  it('resets to the first page when the page size changes', async () => {
    const { locator } = await mountFull();

    await jumpToPage(locator, '5');
    await expect
      .element(locator.getByTestId('pagination-range'))
      .toHaveTextContent('41 - 50 di 100 Elementi');

    await selectPageSize(locator, '20');

    await expect
      .element(locator.getByTestId('pagination-range'))
      .toHaveTextContent('1 - 20 di 100 Elementi');
    await expect
      .element(locator.getByTestId('pagination-page-count'))
      .toHaveTextContent('di 5 Pagine');
  });

  it('changes the page from the page jumper', async () => {
    const { locator } = await mountFull();

    await jumpToPage(locator, '4');

    await expect
      .element(locator.getByTestId('pagination-range'))
      .toHaveTextContent('31 - 40 di 100 Elementi');
  });

  it('pulls the page back when the page count shrinks under it', async () => {
    const { locator, host } = await mountFull();

    await jumpToPage(locator, '10');
    await expect
      .element(locator.getByTestId('pagination-range'))
      .toHaveTextContent('91 - 100 di 100 Elementi');

    // A direct model write must pull the page back; the select resets to the first page instead.
    host.currentPageSize.set(50);

    await expect
      .element(locator.getByTestId('pagination-range'))
      .toHaveTextContent('51 - 100 di 100 Elementi');
    await expect
      .element(locator.getByTestId('pagination-page-count'))
      .toHaveTextContent('di 2 Pagine');
  });

  it('drops the pieces whose boolean is off', async () => {
    const { locator, showPageSize, showRange, showPageJumper } = await mountFull();

    await expect.element(locator.getByTestId('pagination-range')).toBeInTheDocument();
    await expect.element(locator.getByTestId('pagination-page-count')).toBeInTheDocument();
    await expect
      .element(locator.getByRole('combobox', { name: 'Elementi per pagina:' }))
      .toBeInTheDocument();

    showPageSize.set(false);
    showRange.set(false);
    showPageJumper.set(false);

    await expect.element(locator.getByTestId('pagination-range')).not.toBeInTheDocument();
    await expect.element(locator.getByTestId('pagination-page-count')).not.toBeInTheDocument();
    await expect.element(locator.getByRole('combobox')).not.toBeInTheDocument();
    await expect.poll(() => locator.getByTestId('pagination-divider').elements()).toHaveLength(0);
    await expect.element(locator.getByRole('button', { name: 'Pagina successiva' })).toBeEnabled();
  });

  it('drops the rule with the page jumper', async () => {
    const { locator, showPageJumper } = await mountFull();

    await expect.element(locator.getByTestId('pagination-page-count')).toBeInTheDocument();

    showPageJumper.set(false);

    await expect.element(locator.getByTestId('pagination-page-count')).not.toBeInTheDocument();
    await expect.poll(() => locator.getByTestId('pagination-divider').elements()).toHaveLength(0);
    await expect
      .element(locator.getByTestId('pagination-range'))
      .toHaveTextContent('1 - 10 di 100 Elementi');
  });

  it('drops the strip and its tile when the nav is off', async () => {
    const { locator, showNav } = await mountFull();

    await expect
      .element(locator.getByRole('navigation', { name: 'Paginazione' }))
      .toBeInTheDocument();

    showNav.set(false);

    await expect
      .element(locator.getByRole('navigation', { name: 'Paginazione' }))
      .not.toBeInTheDocument();
  });

  it('disables the selects and the strip together', async () => {
    const { locator, disabled } = await mountFull();

    disabled.set(true);

    await expect.element(locator.getByRole('button', { name: 'Pagina successiva' })).toBeDisabled();
    // The Select exposes its disabled state as `data-disabled` and removes it from the tab order;
    // it does not set `aria-disabled`, so `toBeDisabled()` is not the assertion to make here.
    await expect
      .element(locator.getByRole('combobox', { name: 'Elementi per pagina:' }))
      .toHaveAttribute('data-disabled');
    await expect
      .element(locator.getByRole('combobox', { name: 'Vai a pagina' }))
      .toHaveAttribute('data-disabled');
  });

  it('lays the bar out on the spec board', async () => {
    const { locator } = await mountBoard();

    const bar = locator.getByTestId('pagination-bar').element() as HTMLElement;
    const nav = locator.getByTestId('pagination-nav').element() as HTMLElement;
    const dividers = locator.getByTestId('pagination-divider').elements() as HTMLElement[];
    const previous = locator.getByRole('button', { name: 'Pagina precedente' }).element();
    const next = locator.getByRole('button', { name: 'Pagina successiva' }).element();
    const box = (element: Element) => element.getBoundingClientRect();

    // The spec's 74px board leaves its 8px vertical padding with 58px for the rule.
    expect(Math.round(box(bar).height)).toBe(74);
    expect(dividers).toHaveLength(1);
    expect(Math.round(box(dividers[0]!).height)).toBe(58);

    // The cursor tile is white, two 38px buttons wide, and sits flush with the bar's right edge.
    expect(getComputedStyle(nav).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(Math.round(box(nav).width)).toBe(76);
    expect(Math.round(box(nav).right)).toBe(Math.round(box(bar).right));
    expect([Math.round(box(previous).width), Math.round(box(previous).height)]).toEqual([38, 44]);
    expect(Math.round(box(next).left)).toBe(Math.round(box(previous).right));
  });

  it.each([1016, 900, 850, 800, 700])(
    'keeps the cursor tile on the bar line at width %i',
    async width => {
      const { locator } = await mountBoard(signal(width));
      const bar = locator.getByTestId('pagination-bar').element() as HTMLElement;
      const nav = locator.getByTestId('pagination-nav').element() as HTMLElement;

      // The bar used to wrap, which dropped the tile under the controls as soon as the three
      // regions did not fit — at 850px the bar grew to 118px with the tile on a second line.
      await expect
        .poll(() => Math.round(nav.getBoundingClientRect().top))
        .toBe(Math.round(bar.getBoundingClientRect().top));
    }
  );
});
