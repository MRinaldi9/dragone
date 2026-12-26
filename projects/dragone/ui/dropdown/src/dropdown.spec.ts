import { Component, computed, input, model, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { page, userEvent } from 'vitest/browser';

import { Dropdown } from './dropdown';
import { DropdownOption } from './dropdown-option/dropdown-option';
import { DropdownPortal } from './dropdown-portal/dropdown-portal';
import { DropdownSearch } from './dropdown-search/dropdown-search';
import { DropdownTrigger } from './dropdown-trigger/dropdown-trigger';

@Component({
  imports: [Dropdown, DropdownOption, DropdownPortal, DropdownSearch, DropdownTrigger],
  template: `
    <button
      drgnDropdownTrigger
      data-testid="trigger"
      aria-label="Trigger"
      [multiple]="multiple()"
      (valueChange)="value.set($event)"
    >
      Trigger
      @if (value()) {
        · <span data-testid="trigger-value">{{ value() }}</span>
      }
      <drgn-dropdown *drgnDropdownPortal>
        @if (withSearch()) {
          <drgn-dropdown-search (queryChange)="query.set($event)" />
        }
        @for (option of visibleOptions(); track option.value) {
          <drgn-dropdown-option [value]="option.value" [disabled]="option.disabled">
            {{ option.label }}
          </drgn-dropdown-option>
        }
      </drgn-dropdown>
    </button>
    <button data-testid="after">Dopo</button>
  `
})
class TestHostComponent {
  readonly value = signal<string | undefined>(undefined);
  readonly withSearch = input(false);
  readonly manyOptions = input(false);
  readonly multiple = input(false);
  readonly query = model('');

  readonly #options = [
    { value: 'a', label: 'Opzione A', disabled: false },
    { value: 'b', label: 'Opzione B', disabled: false },
    { value: 'c', label: 'Opzione C', disabled: true }
  ];

  // A list far taller than the panel's max height, to exercise the option-list scrolling.
  readonly #manyOptions = Array.from({ length: 40 }, (_, index) => ({
    value: `opt-${index}`,
    label: `Opzione ${index + 1}`,
    disabled: false
  }));

  // Filtering is the consumer's job: DropdownSearch only emits the query.
  readonly visibleOptions = computed(() => {
    if (this.manyOptions()) {
      return this.#manyOptions;
    }
    const query = this.query().trim().toLowerCase();
    return this.#options.filter(option => option.label.toLowerCase().includes(query));
  });
}

describe(Dropdown, () => {
  it('renders the panel with the listbox role once opened', async () => {
    const { locator } = await render(TestHostComponent);
    await locator.getByTestId('trigger').click();

    await expect.element(page.getByRole('listbox')).toBeInTheDocument();
  });

  it('floats the panel and keeps the listbox semantics on the option list', async () => {
    const { locator } = await render(TestHostComponent);
    const trigger = locator.getByTestId('trigger');
    await trigger.click();

    // Querying by role and name proves the popup resolves the trigger's accessible name.
    const listbox = page.getByRole('listbox', { name: 'Trigger' });

    await expect.element(listbox).toHaveAttribute('aria-label', 'Trigger');

    // The panel is a named non-modal dialog wrapping the search row and the listbox.
    const panel = page.getByRole('dialog', { name: 'Trigger' });

    await expect.element(panel).toHaveAttribute('aria-label', 'Trigger');
    await expect.element(panel).not.toHaveAttribute('aria-modal');
    await expect.element(panel).not.toHaveAttribute('aria-multiselectable');
    expect(getComputedStyle(panel.element()).position).toBe('absolute');

    // The combobox points at the listbox id, not at the panel.
    await expect.poll(() => listbox.element().id).not.toBe('');
    await expect.element(trigger).toHaveAttribute('aria-controls', listbox.element().id);
  });

  it('keeps aria-multiselectable on the listbox when multiple changes while open', async () => {
    const multiple = signal(false);
    const { locator } = await render(TestHostComponent, { inputs: { multiple } });
    await locator.getByTestId('trigger').click();
    const listbox = page.getByRole('listbox');

    await expect.element(listbox).toHaveAttribute('aria-multiselectable', 'false');

    multiple.set(true);

    await expect.element(listbox).toHaveAttribute('aria-multiselectable', 'true');
    await expect
      .element(page.getByRole('dialog', { name: 'Trigger' }))
      .not.toHaveAttribute('aria-multiselectable');
  });

  it('shows the empty message when there is no option', async () => {
    const query = signal('zzz');
    const { locator } = await render(TestHostComponent, { inputs: { query } });
    await locator.getByTestId('trigger').click();

    await expect.element(page.getByRole('status')).toHaveTextContent('Nessun risultato');
    await expect.element(page.getByRole('listbox')).not.toBeInTheDocument();
  });

  it('renders each projected option with the option role', async () => {
    const { locator } = await render(TestHostComponent);
    await locator.getByTestId('trigger').click();

    await expect.element(page.getByRole('option', { name: 'Opzione A' })).toBeInTheDocument();
    await expect.element(page.getByRole('option', { name: 'Opzione B' })).toBeInTheDocument();
    await expect.element(page.getByRole('option', { name: 'Opzione C' })).toBeInTheDocument();
  });

  it('caps the option list height and scroll the overflow', async () => {
    const { locator } = await render(TestHostComponent, { inputs: { manyOptions: true } });
    await locator.getByTestId('trigger').click();

    const listbox = page.getByRole('listbox');
    await expect.element(listbox).toBeInTheDocument();

    expect(listbox.element().clientHeight).toBeLessThanOrEqual(240);
    expect(listbox.element().scrollHeight).toBeGreaterThan(listbox.element().clientHeight);
  });

  it('scrolls the keyboard-active option into view', async () => {
    const { locator } = await render(TestHostComponent, { inputs: { manyOptions: true } });
    const trigger = locator.getByTestId('trigger');
    await trigger.click();

    // The last option sits well below the fold until End activates it.
    await userEvent.keyboard('{End}');

    const listbox = page.getByRole('listbox');
    const lastOption = page.getByRole('option', { name: 'Opzione 40' });
    await expect.element(lastOption).toBeInTheDocument();

    await expect
      .poll(() => {
        const optionRect = lastOption.element().getBoundingClientRect();
        const listboxRect = listbox.element().getBoundingClientRect();

        return optionRect.bottom <= listboxRect.bottom + 1 && optionRect.top >= listboxRect.top - 1;
      })
      .toBe(true);
  });

  it('selects an option on click and surfaces the value on the trigger', async () => {
    const { locator } = await render(TestHostComponent);
    const trigger = locator.getByTestId('trigger');
    await trigger.click();

    await page.getByRole('option', { name: 'Opzione B' }).click();

    await expect.element(trigger.getByTestId('trigger-value')).toHaveTextContent('b');
  });

  it('marks the selected option with aria-selected and the check icon', async () => {
    const { locator } = await render(TestHostComponent);
    const trigger = locator.getByTestId('trigger');
    await trigger.click();
    await page.getByRole('option', { name: 'Opzione A' }).click();

    // Selecting closes the panel, so re-open it to assert the persisted selected state.
    await trigger.click();

    const optionA = page.getByRole('option', { name: 'Opzione A' });

    await expect.element(optionA).toHaveAttribute('aria-selected', 'true');
    await expect.element(page.getByTestId('selected-icon')).toBeInTheDocument();
  });

  it('does not select a disabled option on click', async () => {
    const { locator } = await render(TestHostComponent);
    await locator.getByTestId('trigger').click();

    await page.getByRole('option', { name: 'Opzione C' }).click();

    // The click is processed (the option stays on screen) but must not produce a selection.
    await expect.element(page.getByRole('option', { name: 'Opzione C' })).toBeVisible();
    await expect.element(locator.getByTestId('trigger-value')).not.toBeInTheDocument();
  });

  it('keeps focus on the trigger and the combobox role when there is no search field', async () => {
    const { locator } = await render(TestHostComponent);
    const trigger = locator.getByTestId('trigger');
    await trigger.click();

    await expect.element(trigger).toHaveFocus();
    await expect.element(trigger).toHaveAttribute('role', 'combobox');
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  describe('with a search field', () => {
    // Opens the panel and waits until the search field holds focus.
    const openWithSearch = async () => {
      const { locator } = await render(TestHostComponent, { inputs: { withSearch: true } });
      const trigger = locator.getByTestId('trigger');
      await trigger.click();

      const search = page.getByPlaceholder('Cerca');

      await expect.element(search).toBeInTheDocument();

      await vi.waitFor(() => expect(document.activeElement).toBe(search.element()));

      return { locator, trigger, search };
    };

    it('moves focus into the search field when the panel opens', async () => {
      const { search } = await openWithSearch();

      await expect.element(search).toHaveFocus();
    });

    it('drives the option list with the arrow keys and select with Enter', async () => {
      const { trigger } = await openWithSearch();

      // The panel opens with the first option active, so one ArrowDown moves to the second.
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Enter}');

      await expect.element(trigger.getByTestId('trigger-value')).toHaveTextContent('b');
    });

    it('supports ArrowUp and ArrowDown from the search field', async () => {
      const { trigger } = await openWithSearch();

      // Walk the list with the navigation keys, landing back on the first option.
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{ArrowUp}');
      await userEvent.keyboard('{Enter}');

      await expect.element(trigger.getByTestId('trigger-value')).toHaveTextContent('a');
    });

    it('leaves Home and End to the caret, not to the option list', async () => {
      const { trigger, search } = await openWithSearch();

      // The search is a text field now: Home/End move the caret, so the active option stays first.
      await search.fill('op');
      await userEvent.keyboard('{End}');

      expect((search.element() as HTMLInputElement).selectionStart).toBe(2);

      await userEvent.keyboard('{Home}');

      expect((search.element() as HTMLInputElement).selectionStart).toBe(0);

      await userEvent.keyboard('{Enter}');

      await expect.element(trigger.getByTestId('trigger-value')).toHaveTextContent('a');
    });

    it('does not show the keyboard focus ring on a pointer-opened panel', async () => {
      const { search } = await openWithSearch();
      const group = search.element().closest('drgn-input-group') as HTMLElement;

      // Focus is moved into the field programmatically, so the keyboard indicator must stay off
      // while the user arrow-navigates the options.
      expect(getComputedStyle(group).boxShadow).toBe('none');
    });

    it('still selects an option by click while the search holds focus', async () => {
      const { trigger } = await openWithSearch();

      await page.getByRole('option', { name: 'Opzione B' }).click();

      await expect.element(trigger.getByTestId('trigger-value')).toHaveTextContent('b');
    });

    it('closes on Tab and moves focus to the next control', async () => {
      const { locator, trigger, search } = await openWithSearch();
      const after = locator.getByTestId('after');

      // The trigger stays in the tab order while the panel is open, so Tab leaves the panel from
      // the trigger's place instead of restarting from the top of the document.
      expect(trigger.element().tabIndex).toBe(0);

      await userEvent.tab();

      await expect.element(search).not.toBeInTheDocument();
      await expect.element(after).toHaveFocus();
    });

    it('hands the combobox to the search field and back to the trigger', async () => {
      const { trigger, search } = await openWithSearch();
      const listbox = page.getByRole('listbox');

      await expect.element(listbox).toBeInTheDocument();

      await expect.element(search).toHaveAttribute('role', 'combobox');
      await expect.element(search).toHaveAttribute('aria-expanded', 'true');
      await expect.element(search).toHaveAttribute('aria-autocomplete', 'list');
      await expect.poll(() => listbox.element().id).not.toBe('');
      await expect.element(search).toHaveAttribute('aria-controls', listbox.element().id);
      // The trigger falls back to its native role while the search field owns the combobox.
      await expect.element(trigger).not.toHaveAttribute('role');
      await expect.element(trigger).not.toHaveAttribute('aria-expanded');
      await expect.element(trigger).not.toHaveAttribute('aria-activedescendant');

      await userEvent.keyboard('{Escape}');

      await expect.element(search).not.toBeInTheDocument();
      await expect.element(trigger).toHaveAttribute('role', 'combobox');
    });

    it('points aria-activedescendant at the active option', async () => {
      const { search } = await openWithSearch();
      const optionA = page.getByRole('option', { name: 'Opzione A' });
      const optionB = page.getByRole('option', { name: 'Opzione B' });

      await expect.element(optionA).toBeInTheDocument();
      await expect.element(optionB).toBeInTheDocument();
      await expect.poll(() => optionA.element().id).not.toBe('');
      await expect
        .poll(() => search.element().getAttribute('aria-activedescendant'))
        .toBe(optionA.element().id);

      await userEvent.keyboard('{ArrowDown}');

      await expect
        .poll(() => search.element().getAttribute('aria-activedescendant'))
        .toBe(optionB.element().id);
    });

    it('keeps the search field out of the listbox it controls', async () => {
      const { search } = await openWithSearch();
      const listbox = page.getByRole('listbox');

      await expect.element(listbox).toBeInTheDocument();
      await expect.poll(() => listbox.element().id).not.toBe('');
      await expect.element(search).toHaveAttribute('aria-controls', listbox.element().id);

      expect(listbox.element().contains(search.element())).toBeFalsy();
    });

    it('announces the empty message when the query matches nothing', async () => {
      const { search } = await openWithSearch();
      const status = page.getByRole('status');

      await expect.element(status).toHaveTextContent('');

      await search.fill('zzz');

      await expect.element(status).toHaveTextContent('Nessun risultato');

      await search.fill('');

      await expect.element(status).toHaveTextContent('');
      await expect.element(page.getByRole('option', { name: 'Opzione A' })).toBeInTheDocument();
    });

    it('narrows the options to the query and selects the remaining match', async () => {
      const { trigger, search } = await openWithSearch();

      await search.fill('b');

      await expect.element(page.getByRole('option', { name: 'Opzione A' })).not.toBeInTheDocument();
      await expect.element(page.getByRole('option', { name: 'Opzione B' })).toBeInTheDocument();

      // Only the match is left, so ArrowDown lands on it whatever was active before filtering.
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Enter}');

      await expect.element(trigger.getByTestId('trigger-value')).toHaveTextContent('b');
    });

    it('closes on Escape and returns focus to the trigger', async () => {
      const { trigger, search } = await openWithSearch();

      await userEvent.keyboard('{Escape}');

      await expect.element(search).not.toBeInTheDocument();
      await expect.element(trigger).toHaveFocus();
    });
  });

  it('emits queryChange when typing in the search field', async () => {
    const queryChange = vi.fn<(query: string) => void>();
    const { locator } = await render(TestHostComponent, {
      inputs: { withSearch: true },
      outputs: { queryChange }
    });
    await locator.getByTestId('trigger').click();

    await page.getByPlaceholder('Cerca').fill('Opz');

    expect(queryChange).toHaveBeenCalledWith('Opz');
  });
});
