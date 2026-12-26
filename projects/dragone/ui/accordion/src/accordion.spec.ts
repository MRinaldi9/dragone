import { Component, input, type WritableSignal, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { Accordion } from './accordion';
import { AccordionItem } from './accordion-item/accordion-item';

@Component({
  imports: [Accordion, AccordionItem],

  template: `
    <drgn-accordion [disabled]="disabledAccordion()" [collapse]="collapseAccordion()">
      <drgn-accordion-item
        heading="Item 1"
        [theme]="variantColor()"
        [disabled]="disabledAccordionItem()"
      >
        <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
      </drgn-accordion-item>
    </drgn-accordion>
  `,
  styles: `
    :host {
      --drgn-motion-duration-medium: 500ms;
    }
  `
})
class TestHostAccordion {
  variantColor = input<'light' | 'dark'>('dark');
  disabledAccordion = input(false);
  disabledAccordionItem = input(false);
  collapseAccordion = input(false);
}

const mountAccordion = async (
  options: {
    collapseAccordion?: WritableSignal<boolean>;
  } = {}
) => {
  const variantColor = signal<'light' | 'dark'>('dark');
  const disabledAccordion = signal(false);
  const disabledAccordionItem = signal(false);
  const collapseAccordion = options.collapseAccordion ?? signal(false);
  const { locator } = await render(TestHostAccordion, {
    inputs: { variantColor, disabledAccordion, disabledAccordionItem, collapseAccordion }
  });

  return { locator, variantColor, disabledAccordion, disabledAccordionItem, collapseAccordion };
};

describe(Accordion, () => {
  it('renders an accordion item with its heading', async () => {
    const { locator } = await mountAccordion();

    await expect.element(locator.getByRole('heading', { name: 'Item 1' })).toBeInTheDocument();
    await expect.element(locator.getByRole('button')).toHaveTextContent('Item 1');
  });

  it('applies the variant color based on the input', async () => {
    const { locator, variantColor } = await mountAccordion();

    await expect.element(locator.getByRole('button')).toHaveAttribute('data-theme', 'dark');

    variantColor.set('light');

    await expect.element(locator.getByRole('button')).toHaveAttribute('data-theme', 'light');
  });

  it('disables the accordion item when the disabled input is true', async () => {
    const { locator, disabledAccordionItem } = await mountAccordion();
    const headerBtn = locator.getByRole('button');

    await expect.element(headerBtn).not.toBeDisabled();

    disabledAccordionItem.set(true);

    await expect.element(headerBtn).toBeDisabled();
  });

  it('disables all accordion items when the accordion disabled input is true', async () => {
    const { locator, disabledAccordion } = await mountAccordion();
    const headerBtn = locator.getByRole('button');

    await expect.element(headerBtn).not.toBeDisabled();

    disabledAccordion.set(true);

    await expect.element(headerBtn).toBeDisabled();
  });

  it('transitions content states on open and close', async () => {
    const { locator } = await mountAccordion({ collapseAccordion: signal(true) });
    const trigger = locator.getByRole('button');
    const content = locator.getByRole('region');

    // Initially closed: persistent data-closed state, hidden until found
    await expect.element(content).toHaveAttribute('data-closed');
    await expect.element(content).toHaveAttribute('hidden', 'until-found');

    // Open: transient data-enter drives the slideDown animation
    await trigger.click();
    await expect.element(content).toHaveAttribute('data-open');
    await expect.element(content).toHaveAttribute('data-enter');
    await expect.element(content).not.toHaveAttribute('data-closed');

    // Animationend clears the transient state
    content.element().dispatchEvent(new Event('animationend'));
    await expect.element(content).not.toHaveAttribute('data-enter');

    // Close: transient data-exit drives the slideUp animation
    await trigger.click();
    await expect.element(content).toHaveAttribute('data-exit');
    await expect.element(content).toHaveAttribute('data-closed');

    // Animationend clears data-exit; data-closed keeps the panel collapsed
    content.element().dispatchEvent(new Event('animationend'));
    await expect.element(content).not.toHaveAttribute('data-exit');
    await expect.element(content).toHaveAttribute('data-closed');
  });
});
