import { Component, input, signal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { Card, type CardType } from '../card';
import { CardImage, type CardImagePosition } from './card-image';

@Component({
  imports: [Card, CardImage],
  template: `
    <drgn-card [type]="type()">
      <drgn-card-image
        data-testid="image"
        src="https://example.com/image.png"
        alt="A descriptive image"
        [position]="position()"
      />
    </drgn-card>
  `
})
class TestHostCardImage {
  type = input<CardType>('portrait');
  position = input<CardImagePosition | undefined>();
}

describe(CardImage, () => {
  async function mountCardImage() {
    const src = signal('https://example.com/image.png');
    const alt = signal('A descriptive image');
    const position = signal<CardImagePosition | undefined>(undefined);

    const { locator } = await render(CardImage, { inputs: { src, alt, position } });

    return { locator, position };
  }

  async function mountCardImageInCard() {
    const type = signal<CardType>('portrait');
    const position = signal<CardImagePosition | undefined>(undefined);

    const { locator } = await render(TestHostCardImage, { inputs: { type, position } });

    return { locator, type, position };
  }

  it('renders the image with src and alt', async () => {
    const { locator } = await mountCardImage();
    const img = locator.getByRole('img', { name: 'A descriptive image' });

    await expect.element(img).toBeVisible();
    await expect.element(img).toHaveAttribute('src', 'https://example.com/image.png');
  });

  it('reflects the position on the host', async () => {
    const { locator, position } = await mountCardImage();

    position.set('left');

    await expect.element(locator).toHaveAttribute('data-position', 'left');
  });

  it('defaults to top outside a landscape card', async () => {
    const { locator } = await mountCardImage();

    await expect.element(locator).toHaveAttribute('data-position', 'top');
  });

  it('defaults to left inside a landscape card', async () => {
    const { locator, type } = await mountCardImageInCard();

    type.set('landscape');

    await expect.element(locator.getByTestId('image')).toHaveAttribute('data-position', 'left');
  });

  it('lets an explicit position win over the card type', async () => {
    const { locator, type, position } = await mountCardImageInCard();

    type.set('landscape');
    position.set('right');

    await expect.element(locator.getByTestId('image')).toHaveAttribute('data-position', 'right');
  });
});
