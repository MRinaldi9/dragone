import { Component, input, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { Status, type StatusType } from './status';

@Component({
  imports: [Status],
  template: `
    <section data-testid="section" drgnStatus>
      <div data-testid="child" [drgnStatus]="childStatus()"></div>
    </section>
  `
})
class TestHostComponent {
  childStatus = input<StatusType>('neutral');
}

describe(Status, () => {
  it('omits data-status for the neutral default', async () => {
    const { getByTestId } = await render(TestHostComponent);
    const section = getByTestId('section');

    await expect.element(section).toBeInTheDocument();
    await expect.element(section).not.toHaveAttribute('data-status');
  });

  it('renders data-status when a non-neutral status is set', async () => {
    const childStatus = signal<StatusType>('neutral');
    const { getByTestId } = await render(TestHostComponent, { inputs: { childStatus } });
    const child = getByTestId('child');

    await expect.element(child).not.toHaveAttribute('data-status');

    childStatus.set('info');

    await expect.element(child).toHaveAttribute('data-status', 'info');
  });
});
