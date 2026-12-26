import '@angular/compiler';
import './src/main.css';

import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed';
import { cdp } from 'vitest/browser';

declare module 'vitest/internal/browser' {
  interface CDPSession {
    send(method: string, params?: Record<string, unknown>): Promise<unknown>;
  }
}

setupTestBed({
  teardown: { destroyAfterEach: false }
});

/*
 * Run every test with `prefers-reduced-motion: reduce` so that the
 * `--drgn-motion-*` durations collapse to 0.001ms. Animations become instant,
 * which keeps tests fast and deterministic (e.g. the select portal detaches
 * almost synchronously instead of waiting for its exit animation).
 */
beforeAll(async () => {
  await cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
  });
});

afterAll(async () => {
  await cdp().send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }]
  });
});
