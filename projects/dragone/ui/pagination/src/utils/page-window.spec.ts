import type { PageWindowItem } from '../pagination.model';
import { buildPageWindow } from './page-window';

const page = (value: number): PageWindowItem => ({
  kind: 'page',
  key: `page-${value}`,
  page: value
});
const before = (): PageWindowItem => ({ kind: 'ellipsis', key: 'ellipsis-before' });
const after = (): PageWindowItem => ({ kind: 'ellipsis', key: 'ellipsis-after' });

// Full sweep of the original nested loop: every current page from 2 through pageCount for each
// of the page counts the window shape was reported against.
const pageBeforeCurrentCases = [8, 10, 11, 20, 42].flatMap(pageCount =>
  Array.from({ length: pageCount - 1 }, (_, index) => ({
    current: index + 2,
    pageCount
  }))
);

describe(buildPageWindow, () => {
  it('returns no pages when the page count is not positive', () => {
    expect(buildPageWindow(1, 0)).toEqual([]);
    expect(buildPageWindow(1, -3)).toEqual([]);
  });

  it('returns every page when the strip fits', () => {
    expect(buildPageWindow(1, 7, 2)).toEqual([
      page(1),
      page(2),
      page(3),
      page(4),
      page(5),
      page(6),
      page(7)
    ]);
    expect(buildPageWindow(3, 5, 2)).toEqual([page(1), page(2), page(3), page(4), page(5)]);
  });

  it('keeps the first pages and the last page on the first page', () => {
    expect(buildPageWindow(1, 10, 2)).toEqual([
      page(1),
      page(2),
      page(3),
      page(4),
      page(5),
      after(),
      page(10)
    ]);
  });

  it('shows the leading ellipsis from the third page on', () => {
    // Page 2 still reaches the first page, so nothing is skipped before the window.
    expect(buildPageWindow(2, 10, 2)).not.toContainEqual(before());
    expect(buildPageWindow(3, 10, 2)).toEqual([
      page(1),
      before(),
      page(2),
      page(3),
      page(4),
      after(),
      page(10)
    ]);
  });

  it('centers the window on a middle page', () => {
    expect(buildPageWindow(5, 10, 2)).toEqual([
      page(1),
      before(),
      page(4),
      page(5),
      page(6),
      after(),
      page(10)
    ]);
    expect(buildPageWindow(21, 42, 2)).toEqual([
      page(1),
      before(),
      page(20),
      page(21),
      page(22),
      after(),
      page(42)
    ]);
  });

  it.each(pageBeforeCurrentCases)(
    'keeps the page before the current one in the window (page $current of $pageCount)',
    ({ current, pageCount }) => {
      expect(buildPageWindow(current, pageCount, 2)).toContainEqual(page(current - 1));
    }
  );

  it('keeps the last pages and the first page on the last page', () => {
    expect(buildPageWindow(10, 10, 2)).toEqual([
      page(1),
      before(),
      page(6),
      page(7),
      page(8),
      page(9),
      page(10)
    ]);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])(
    'keeps a constant cell count of 7 on page %i, so the strip never changes width',
    currentPage => {
      expect(buildPageWindow(currentPage, 10, 2)).toHaveLength(7);
    }
  );

  it.each(Array.from({ length: 40 }, (_, index) => index + 1))(
    'keeps the current page %i inside the window',
    currentPage => {
      expect(buildPageWindow(currentPage, 40, 2)).toContainEqual(page(currentPage));
    }
  );

  it('clamps an out-of-range current page', () => {
    expect(buildPageWindow(0, 10, 2)).toEqual([
      page(1),
      page(2),
      page(3),
      page(4),
      page(5),
      after(),
      page(10)
    ]);
    expect(buildPageWindow(99, 10, 2)).toEqual([
      page(1),
      before(),
      page(6),
      page(7),
      page(8),
      page(9),
      page(10)
    ]);
  });

  it('sizes the strip from the sibling count', () => {
    expect(buildPageWindow(3, 10, 1)).toEqual([page(1), before(), page(3), after(), page(10)]);
    expect(buildPageWindow(3, 10, 1)).toHaveLength(5);
    // Below 1 the window would not be able to hold the current page, so it is treated as 1.
    expect(buildPageWindow(3, 10, 0)).toEqual([page(1), before(), page(3), after(), page(10)]);
  });

  it('gives every cell a unique, stable key', () => {
    const keys = buildPageWindow(5, 20, 2).map(item => item.key);

    expect(new Set(keys).size).toBe(keys.length);
  });
});
