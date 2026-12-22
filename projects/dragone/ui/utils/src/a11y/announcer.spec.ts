import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, type Provider } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';

import { setUpManualForward } from '@dragone/ui/tests/setup-timer-mode';

import { Announcer, injectAnnouncerState, provideAnnouncementDelay } from './announcer';

class LiveAnnouncerFake {
  readonly messages: string[] = [];
  clears = 0;

  announce(message: string): Promise<void> {
    this.messages.push(message);
    return Promise.resolve();
  }

  clear(): void {
    this.clears += 1;
  }
}

@Component({
  selector: 'drgn-announcer-host',
  template: `
    <button data-testid="announce" (click)="announcer().announce('Hello')">Announce</button>
    <button data-testid="announce-interrupt" (click)="announcer().announce('interrupt')">
      Interrupt
    </button>
    <button
      data-testid="announce-sequence"
      (click)="announcer().announceSequence(['first', 'second'])"
    >
      Sequence
    </button>
    <button data-testid="announce-other-sequence" (click)="announcer().announceSequence(['third'])">
      Other sequence
    </button>
    <button data-testid="clear" (click)="announcer().clear()">Clear</button>
  `,
  hostDirectives: [Announcer]
})
class AnnouncerHost {
  readonly announcer = injectAnnouncerState();
}

async function mountAnnouncer(providers: Provider[] = []) {
  const liveAnnouncer = new LiveAnnouncerFake();

  const { getByTestId } = await render(AnnouncerHost, {
    providers: [{ provide: LiveAnnouncer, useValue: liveAnnouncer }, ...providers]
  });

  return { getByTestId, liveAnnouncer };
}

describe(Announcer, () => {
  it('announces a single message', async () => {
    const { getByTestId, liveAnnouncer } = await mountAnnouncer();

    await getByTestId('announce').click();

    expect(liveAnnouncer.messages).toEqual(['Hello']);
  });

  it('announces each message in a sequence, spaced by a delay', async () => {
    setUpManualForward();
    const { getByTestId, liveAnnouncer } = await mountAnnouncer();

    await getByTestId('announce-sequence').click();

    expect(liveAnnouncer.messages).toEqual(['first']);

    await vi.runAllTimersAsync();

    expect(liveAnnouncer.messages).toEqual(['first', 'second']);
  });

  it('cancels an in-flight sequence when a new announcement is made', async () => {
    setUpManualForward();
    const { getByTestId, liveAnnouncer } = await mountAnnouncer();

    await getByTestId('announce-sequence').click();
    await getByTestId('announce-interrupt').click();

    await vi.runAllTimersAsync();

    expect(liveAnnouncer.messages).toEqual(['first', 'interrupt']);
  });

  it('cancels an in-flight sequence when a newer sequence starts', async () => {
    setUpManualForward();
    const { getByTestId, liveAnnouncer } = await mountAnnouncer();

    await getByTestId('announce-sequence').click();
    await getByTestId('announce-other-sequence').click();

    await vi.runAllTimersAsync();

    expect(liveAnnouncer.messages).toEqual(['first', 'third']);
  });

  it('uses the delay provided via provideAnnouncementDelay', async () => {
    setUpManualForward();
    const { getByTestId, liveAnnouncer } = await mountAnnouncer([provideAnnouncementDelay(100)]);

    // A native click triggers the sequence without a pending locator action, so the runner
    // cannot advance the fake clock by the action's real duration.
    (getByTestId('announce-sequence').element() as HTMLElement).click();

    await vi.advanceTimersByTimeAsync(99);

    expect(liveAnnouncer.messages).toEqual(['first']);

    await vi.advanceTimersByTimeAsync(1);

    expect(liveAnnouncer.messages).toEqual(['first', 'second']);
  });

  it('clears the live region', async () => {
    const { getByTestId, liveAnnouncer } = await mountAnnouncer();

    await getByTestId('clear').click();

    expect(liveAnnouncer.clears).toBe(1);
  });
});
