import { signal } from '@angular/core';
import { renderDirective } from '@wismaz/vitest-browser-angular';

import { TestId } from './test-id';

async function mountTestId() {
  const id = signal('target-node');

  const { getByTestId, getByText } = await renderDirective(TestId, {
    template: ` <div [drgnTestId]="id()">Content</div> `,
    hostProps: { id }
  });

  return { getByTestId, getByText, id };
}

describe(TestId, () => {
  it('renders data-testid when ngDevMode is enabled', async () => {
    const { getByTestId, id } = await mountTestId();

    await expect.element(getByTestId('target-node')).toHaveTextContent('Content');

    id.set('updated-node');

    await expect.element(getByTestId('updated-node')).toHaveTextContent('Content');
  });

  it('omits data-testid when ngDevMode is disabled', async () => {
    vi.stubGlobal('ngDevMode', false);
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });

    const { getByText } = await mountTestId();

    await expect.element(getByText('Content')).toHaveTextContent('Content');
    await expect.element(getByText('Content')).not.toHaveAttribute('data-testid');
  });
});
