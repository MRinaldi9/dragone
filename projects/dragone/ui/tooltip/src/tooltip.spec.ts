import { Component, input, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { page, userEvent } from 'vitest/browser';

import { TooltipTrigger } from './tooltip-trigger/tooltip-trigger';
import { type TooltipContext, Tooltip } from './tooltip/tooltip';

@Component({
  imports: [TooltipTrigger],
  template: `
    <button drgnTooltip [tooltipContent]="tooltipContent()" [tooltipDisabled]="tooltipDisabled()">
      Hover me
    </button>
    <button type="button">Altro</button>
  `
})
class TestHostComponent {
  readonly tooltipContent = input<TooltipContext>('This is a helpful tooltip');
  readonly tooltipDisabled = input(false);
}

describe(Tooltip, () => {
  const mountTooltip = async () => {
    const tooltipContent = signal<TooltipContext>('This is a helpful tooltip');
    const tooltipDisabled = signal(false);
    const { locator } = await render(TestHostComponent, {
      inputs: { tooltipContent, tooltipDisabled }
    });

    return {
      tooltipContent,
      tooltipDisabled,
      trigger: locator.getByRole('button', { name: 'Hover me' }),
      other: locator.getByRole('button', { name: 'Altro' })
    };
  };

  it('does not display the tooltip on hover while disabled', async () => {
    const { trigger, other, tooltipDisabled } = await mountTooltip();
    tooltipDisabled.set(true);

    // Hovering away settles the interaction: a wrongly-shown tooltip would linger on the
    // hide delay and be caught by the negative assertion below.
    await userEvent.hover(trigger);
    await userEvent.hover(other);

    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
  });

  it('displays the tooltip on hover', async () => {
    const { trigger } = await mountTooltip();

    await userEvent.hover(trigger);

    await expect.element(page.getByRole('tooltip')).toHaveTextContent('This is a helpful tooltip');
  });

  it('shows title and body', async () => {
    const { trigger, tooltipContent } = await mountTooltip();
    tooltipContent.set({ title: 'Tooltip Title', body: 'Tooltip Body' });

    await userEvent.hover(trigger);

    const tooltip = page.getByRole('tooltip');
    await expect.element(tooltip).toMatchTextContent('Tooltip Title');
    await expect.element(tooltip).toMatchTextContent('Tooltip Body');
  });

  it('shows total tooltip', async () => {
    const action = vi.fn<() => void>();
    const { trigger, tooltipContent } = await mountTooltip();
    tooltipContent.set({
      title: 'Full Tooltip',
      body: 'This is the body of the full tooltip',
      action,
      actionLabel: 'Click Me'
    });

    await userEvent.hover(trigger);

    const tooltip = page.getByRole('tooltip');
    await expect.element(tooltip).toMatchTextContent('Full Tooltip');
    await expect.element(tooltip).toMatchTextContent('This is the body of the full tooltip');
    await expect.element(tooltip).toMatchTextContent('Click Me');

    await page.getByRole('button', { name: 'Click Me' }).click();

    expect(action).toHaveBeenCalledWith();
  });
});
