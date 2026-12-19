import { Component, input, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { userEvent } from 'vitest/browser';

import { Simple } from './simple';

@Component({
  imports: [Simple],
  template: `<drgn-pagination-simple
    data-host="signal"
    [pageCount]="pageCount()"
    [(page)]="page"
  />`
})
class SignalHost {
  readonly pageCount = input(10);
  readonly page = signal(1);
}

@Component({
  imports: [Simple],
  template: `<drgn-pagination-simple
    data-host="two-way"
    [pageCount]="pageCount()"
    [(page)]="page"
  />`
})
class TwoWayHost {
  readonly pageCount = input(10);
  page = 1;
}

const mountSimple = async () => {
  const page = signal(1);
  const pageCount = signal(10);
  const disabled = signal(false);
  const showPages = signal(true);
  const showNav = signal(true);
  const pageChange = vi.fn<(value: number) => void>();

  const { locator } = await render(Simple, {
    inputs: { page, pageCount, disabled, showPages, showNav },
    outputs: { pageChange }
  });

  return { locator, page, pageCount, disabled, showPages, showNav, pageChange };
};

const mountSignalHost = async () => {
  const { locator } = await render(SignalHost, { inputs: { pageCount: signal(10) } });

  return { locator };
};

const mountTwoWayHost = async () => {
  const { locator } = await render(TwoWayHost, { inputs: { pageCount: signal(10) } });

  return { locator };
};

const pageNumbers = (
  locator: Awaited<ReturnType<typeof mountSimple>>['locator']
): (string | undefined)[] =>
  locator
    .getByRole('button', { name: /^Pagina \d+$/ })
    .elements()
    .map(button => button.textContent?.trim());

const cellCount = (locator: Awaited<ReturnType<typeof mountSimple>>['locator']): number =>
  locator.getByRole('button', { name: /^Pagina \d+$/ }).elements().length +
  locator.getByText('…').elements().length;

describe(Simple, () => {
  it('renders a navigation landmark with the page buttons', async () => {
    const { locator } = await mountSimple();

    // The component host is the navigation landmark itself, so assert it on the root element.
    await expect.element(locator).toHaveAttribute('role', 'navigation');
    await expect.element(locator).toHaveAttribute('aria-label', 'Paginazione');
    await expect.element(locator.getByRole('button', { name: 'Pagina 1' })).toBeInTheDocument();
    await expect.element(locator.getByRole('button', { name: 'Pagina 10' })).toBeInTheDocument();
  });

  it('marks the current page with aria-current', async () => {
    const { locator } = await mountSimple();

    await expect
      .element(locator.getByRole('button', { name: 'Pagina 1' }))
      .toHaveAttribute('aria-current', 'page');
    await expect
      .element(locator.getByRole('button', { name: 'Pagina 2' }))
      .not.toHaveAttribute('aria-current');
  });

  it('emits the page the user picks', async () => {
    const { locator, pageChange } = await mountSimple();

    await locator.getByRole('button', { name: 'Pagina 3' }).click();

    expect(pageChange).toHaveBeenCalledWith(3);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])(
    'keeps the same number of cells on page %i',
    async currentPage => {
      const { locator, page } = await mountSimple();

      page.set(currentPage);

      await expect
        .element(locator.getByRole('button', { name: `Pagina ${currentPage}` }))
        .toHaveAttribute('aria-current', 'page');

      expect(cellCount(locator)).toBe(7);
    }
  );

  it('shows the leading ellipsis from the third page on', async () => {
    const { locator } = await mountSignalHost();

    await locator.getByRole('button', { name: 'Pagina successiva' }).click();
    // Page 2 still reaches page 1, so only the trailing run is skipped.
    await expect
      .element(locator.getByRole('button', { name: 'Pagina 2' }))
      .toHaveAttribute('aria-current', 'page');
    await expect.poll(() => locator.getByText('…').elements()).toHaveLength(1);

    await locator.getByRole('button', { name: 'Pagina successiva' }).click();

    await expect
      .element(locator.getByRole('button', { name: 'Pagina 3' }))
      .toHaveAttribute('aria-current', 'page');
    await expect.poll(() => locator.getByText('…').elements()).toHaveLength(2);
  });

  it('centers the strip on the current page so the one before stays clickable', async () => {
    // Reported from the UI: with the window opening on the current page, page 3 showed "3 4 5" and
    // the only way back was the previous button.
    const { locator } = await mountSignalHost();

    await locator.getByRole('button', { name: 'Pagina successiva' }).click();
    await expect
      .element(locator.getByRole('button', { name: 'Pagina 2' }))
      .toHaveAttribute('aria-current', 'page');
    await locator.getByRole('button', { name: 'Pagina successiva' }).click();
    await expect
      .element(locator.getByRole('button', { name: 'Pagina 3' }))
      .toHaveAttribute('aria-current', 'page');

    expect(pageNumbers(locator)).toEqual(['1', '2', '3', '4', '10']);

    await locator.getByRole('button', { name: 'Pagina 2' }).click();

    await expect
      .element(locator.getByRole('button', { name: 'Pagina 2' }))
      .toHaveAttribute('aria-current', 'page');
  });

  it('navigates when the consumer binds page two-way', async () => {
    // The stories and real consumers must two-way bind `page`: a one-way binding pins the
    // Primitive's controlled state and the strip would emit without moving.
    const { locator } = await mountTwoWayHost();

    await expect
      .element(locator.getByRole('button', { name: 'Pagina 1' }))
      .toHaveAttribute('aria-current', 'page');

    await locator.getByRole('button', { name: 'Pagina 3' }).click();

    await expect
      .element(locator.getByRole('button', { name: 'Pagina 3' }))
      .toHaveAttribute('aria-current', 'page');
  });

  it('disables the previous button on the first page', async () => {
    const { locator } = await mountSimple();

    await expect.element(locator.getByRole('button', { name: 'Pagina precedente' })).toBeDisabled();
    await expect.element(locator.getByRole('button', { name: 'Pagina successiva' })).toBeEnabled();
  });

  it('disables the next button on the last page', async () => {
    const { locator, page } = await mountSimple();

    page.set(10);

    await expect.element(locator.getByRole('button', { name: 'Pagina successiva' })).toBeDisabled();
  });

  it('renders an ellipsis for a skipped run of pages', async () => {
    const { locator } = await mountSimple();

    await expect.element(locator.getByText('…')).toBeInTheDocument();
    await expect.element(locator.getByRole('button', { name: 'Pagina 7' })).not.toBeInTheDocument();
  });

  it('hides the page buttons when showPages is off', async () => {
    const { locator, showPages } = await mountSimple();

    await expect.element(locator.getByRole('button', { name: 'Pagina 1' })).toBeInTheDocument();

    showPages.set(false);

    await expect.element(locator.getByRole('button', { name: 'Pagina 1' })).not.toBeInTheDocument();
    await expect
      .element(locator.getByRole('button', { name: 'Pagina precedente' }))
      .toBeInTheDocument();
  });

  it('hides the previous/next buttons when showNav is off', async () => {
    const { locator, showNav } = await mountSimple();

    await expect
      .element(locator.getByRole('button', { name: 'Pagina successiva' }))
      .toBeInTheDocument();

    showNav.set(false);

    await expect
      .element(locator.getByRole('button', { name: 'Pagina successiva' }))
      .not.toBeInTheDocument();
    await expect.element(locator.getByRole('button', { name: 'Pagina 1' })).toBeInTheDocument();
  });

  it('reuses the page button element when the window shifts', async () => {
    const { locator, page } = await mountSimple();
    const lastPage = locator.getByRole('button', { name: 'Pagina 10' });
    const before = lastPage.element();

    page.set(5);

    // "Pagina 6" only exists in the page-5 window, so waiting for it proves the window shifted.
    await expect.element(locator.getByRole('button', { name: 'Pagina 6' })).toBeInTheDocument();
    // Same DOM node: Angular moved the tracked view instead of recreating it, so focus survives.
    expect(lastPage.element()).toBe(before);
  });

  it('keeps the disabled current page readable', async () => {
    const { locator, disabled } = await mountSimple();
    const current = locator.getByRole('button', { name: 'Pagina 1' });

    disabled.set(true);

    await expect.element(current).toBeDisabled();
    // The disabled colour must win over the selected one, or the page number disappears on the fill.
    expect(getComputedStyle(current.element()).color).toBe('rgb(91, 101, 113)');
  });

  it('fills the current page with the darkest shade', async () => {
    const { locator } = await mountSimple();
    const current = locator.getByRole('button', { name: 'Pagina 1' });

    await expect.element(current).toHaveAttribute('data-selected');
    expect(getComputedStyle(current.element()).backgroundColor).toBe('rgb(0, 23, 61)');
  });

  it('fills a hovered page tile with the hover shade', async () => {
    const { locator } = await mountSimple();
    const tile = locator.getByRole('button', { name: 'Pagina 3' });

    await tile.hover();

    await expect
      .poll(() => getComputedStyle(tile.element()).backgroundColor)
      .toBe('rgb(0, 54, 143)');
  });

  it('keeps the prev/next hover light so the chevrons stay bare', async () => {
    const { locator } = await mountSimple();
    const next = locator.getByRole('button', { name: 'Pagina successiva' });

    await next.hover();

    await expect
      .poll(() => getComputedStyle(next.element()).backgroundColor)
      .toBe('rgb(217, 228, 247)');
  });

  it('draws the spec focus border and glow on the keyboard-focused tile', async () => {
    const { locator } = await mountSimple();

    await locator.getByRole('button', { name: 'Pagina 3' }).click();
    await userEvent.tab();

    const focused = locator.getByRole('button', { name: 'Pagina 4' });
    await expect.element(focused).toHaveAttribute('data-focus-visible');
    await expect
      .poll(() => getComputedStyle(focused.element()).borderColor)
      .toBe('rgb(0, 101, 209)');
    await expect.poll(() => getComputedStyle(focused.element()).boxShadow).not.toBe('none');
  });

  it('disables every button when the strip is disabled', async () => {
    const { locator, disabled } = await mountSimple();

    disabled.set(true);

    await expect.element(locator.getByRole('button', { name: 'Pagina 3' })).toBeDisabled();
    await expect.element(locator.getByRole('button', { name: 'Pagina successiva' })).toBeDisabled();
  });
});
