import { TestBed } from '@angular/core/testing';

import { Logger, provideLogger } from './logger';

function createLogger() {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  onTestFinished(() => {
    vi.restoreAllMocks();
  });

  TestBed.configureTestingModule({
    providers: [provideLogger('Button')]
  });

  return { logger: TestBed.inject(Logger), warn, error };
}

describe(Logger, () => {
  it('prefixes warn messages with the component name', () => {
    const { logger, warn } = createLogger();

    logger.warn('message', { detail: 1 });

    expect(warn).toHaveBeenCalledWith('[Dragone UI] Button: message', { detail: 1 });
  });

  it('prefixes error messages with the component name', () => {
    const { logger, error } = createLogger();

    logger.error('message');

    expect(error).toHaveBeenCalledWith('[Dragone UI] Button: message');
  });
});
