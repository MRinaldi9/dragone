import { TestBed } from '@angular/core/testing';
import { EventManager, EventManagerPlugin } from '@angular/platform-browser';

import { provideEventsPlugin } from './provide-event-plugins';

function createEventManagerWithPlugin() {
  const delegated: string[] = [];

  class RecordingPlugin extends EventManagerPlugin {
    override supports(eventName: string): boolean {
      return eventName.startsWith('mock:');
    }

    override addEventListener(_element: HTMLElement, eventName: string): VoidFunction {
      delegated.push(eventName);
      return () => undefined;
    }
  }

  TestBed.configureTestingModule({
    providers: [provideEventsPlugin(RecordingPlugin)]
  });

  return { eventManager: TestBed.inject(EventManager), delegated };
}

describe(provideEventsPlugin, () => {
  it('registers the plugin so matching events delegate to it', () => {
    const { eventManager, delegated } = createEventManagerWithPlugin();
    const element = document.createElement('button');

    const teardown = eventManager.addEventListener(element, 'mock:click', () => undefined);

    expect(delegated).toEqual(['mock:click']);
    teardown();
  });
});
