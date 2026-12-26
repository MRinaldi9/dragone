import { LiveAnnouncer } from '@angular/cdk/a11y';
import { signal, type WritableSignal } from '@angular/core';
import { render } from '@wismaz/vitest-browser-angular';
import { userEvent } from 'vitest/browser';

import { setUpFastForward } from '@dragone/ui/tests/setup-timer-mode';

import { FileUpload, type FileUploadValue } from './file-upload';

type FileAnnouncer = (file: File) => string;

class LiveAnnouncerFake {
  readonly messages: string[] = [];

  announce(message: string): Promise<void> {
    this.messages.push(message);
    return Promise.resolve();
  }

  clear(): void {
    this.messages.length = 0;
  }
}

const createFile = (name: string, content = 'content', type = 'text/plain'): File =>
  new File([content], name, { type, lastModified: 123 });

const dropFiles = (button: Element, ...files: File[]): void => {
  const dataTransfer = new DataTransfer();

  for (const file of files) {
    dataTransfer.items.add(file);
  }

  button.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
};

interface MountFileUploadOptions {
  value?: WritableSignal<FileUploadValue | null>;
  multiple?: WritableSignal<boolean>;
  disabled?: WritableSignal<boolean>;
  name?: WritableSignal<string>;
  fileAddedAnnouncer?: FileAnnouncer | WritableSignal<FileAnnouncer>;
  fileRemovedAnnouncer?: FileAnnouncer | WritableSignal<FileAnnouncer>;
}

const mountFileUpload = async (options: MountFileUploadOptions = {}) => {
  const announcer = new LiveAnnouncerFake();
  const touchSpy = vi.fn<() => void>();

  const rendered = await render(FileUpload, {
    inputs: {
      multiple: options.multiple ?? signal(false),
      disabled: options.disabled ?? signal(false),
      ...options
    },
    outputs: { touch: touchSpy },
    providers: [{ provide: LiveAnnouncer, useValue: announcer }]
  });

  return { ...rendered, announcer, touchSpy };
};

const uploadButtonOf = (locator: Awaited<ReturnType<typeof mountFileUpload>>['locator']) =>
  // The upload trigger is the first button of the template, before the chip list.
  locator.getByRole('button').first().element();

describe(FileUpload, () => {
  it('renders the upload button', async () => {
    const { locator } = await mountFileUpload();

    await expect.element(locator.getByRole('button')).toBeVisible();
  });

  it('selects the first file in single mode and announces it', async () => {
    const { locator, announcer } = await mountFileUpload();
    const report = createFile('report.pdf');
    const ignored = createFile('ignored.pdf');
    const button = uploadButtonOf(locator);

    dropFiles(button, report, ignored);

    expect(announcer.messages).toEqual(['File added: report.pdf']);
    await expect
      .element(locator.getByRole('button', { name: 'Remove file report.pdf' }))
      .toBeInTheDocument();
    await expect
      .element(locator.getByRole('button', { name: 'Remove file ignored.pdf' }))
      .not.toBeInTheDocument();
  });

  it('clears the value when the selection is null', async () => {
    const value = signal<FileUploadValue | null>(createFile('existing.pdf'));
    const {
      locator,
      announcer,
      componentClassInstance: component
    } = await mountFileUpload({
      value
    });
    const removeButton = locator.getByRole('button', { name: 'Remove file existing.pdf' });

    await expect.element(removeButton).toBeInTheDocument();

    // No DOM interaction emits `null`; this guards the FormValueControl clearing contract directly.
    component['filesSelected'](null);

    await expect.element(removeButton).not.toBeInTheDocument();
    expect(announcer.messages).toEqual([]);
  });

  it('announces each selected file in multiple mode, spaced by a delay', async () => {
    setUpFastForward();
    const { locator, announcer } = await mountFileUpload({ multiple: signal(true) });
    const first = createFile('first.pdf');
    const second = createFile('second.pdf');
    const button = uploadButtonOf(locator);

    dropFiles(button, first, second);

    expect(announcer.messages).toEqual(['File added: first.pdf']);

    // Fast-forward through the delay between announcements.
    await vi.runAllTimersAsync();

    expect(announcer.messages).toEqual(['File added: first.pdf', 'File added: second.pdf']);
    await expect
      .element(locator.getByRole('button', { name: 'Remove file first.pdf' }))
      .toBeInTheDocument();
    await expect
      .element(locator.getByRole('button', { name: 'Remove file second.pdf' }))
      .toBeInTheDocument();
  });

  it('cancels the previous announcement sequence when files are selected again', async () => {
    setUpFastForward();
    const { locator, announcer } = await mountFileUpload({ multiple: signal(true) });
    const first = createFile('first.pdf');
    const second = createFile('second.pdf');
    const third = createFile('third.pdf');
    const button = uploadButtonOf(locator);

    dropFiles(button, first, second);
    dropFiles(button, third);

    expect(announcer.messages).toEqual(['File added: first.pdf', 'File added: third.pdf']);

    await vi.runAllTimersAsync();

    expect(announcer.messages).toEqual(['File added: first.pdf', 'File added: third.pdf']);
    await expect
      .element(locator.getByRole('button', { name: 'Remove file third.pdf' }))
      .toBeInTheDocument();
    await expect
      .element(locator.getByRole('button', { name: 'Remove file first.pdf' }))
      .not.toBeInTheDocument();
  });

  it('announces the file name in multiple mode when one file is selected', async () => {
    const { locator, announcer } = await mountFileUpload({ multiple: signal(true) });
    const invoice = createFile('invoice.pdf');
    const button = uploadButtonOf(locator);

    dropFiles(button, invoice);

    expect(announcer.messages).toEqual(['File added: invoice.pdf']);
    await expect
      .element(locator.getByRole('button', { name: 'Remove file invoice.pdf' }))
      .toBeInTheDocument();
  });

  it('uses a custom file added announcer for single selection', async () => {
    const fileAddedAnnouncer = vi.fn<FileAnnouncer>(file => `Aggiunto: ${file.name}`);
    const { locator, announcer } = await mountFileUpload({ fileAddedAnnouncer });
    const report = createFile('report.pdf');
    const button = uploadButtonOf(locator);

    dropFiles(button, report);

    expect(fileAddedAnnouncer).toHaveBeenCalledWith(report);
    expect(announcer.messages).toEqual(['Aggiunto: report.pdf']);
    await expect
      .element(locator.getByRole('button', { name: 'Remove file report.pdf' }))
      .toBeInTheDocument();
  });

  it('uses a custom file added announcer for each file in multiple mode', async () => {
    setUpFastForward();
    const fileAddedAnnouncer = vi.fn<FileAnnouncer>(file => `Aggiunto: ${file.name}`);
    const { locator, announcer } = await mountFileUpload({
      multiple: signal(true),
      fileAddedAnnouncer
    });
    const first = createFile('first.pdf');
    const second = createFile('second.pdf');
    const button = uploadButtonOf(locator);

    dropFiles(button, first, second);

    expect(fileAddedAnnouncer).toHaveBeenNthCalledWith(1, first);
    expect(fileAddedAnnouncer).toHaveBeenNthCalledWith(2, second);
    expect(announcer.messages).toEqual(['Aggiunto: first.pdf']);

    await vi.runAllTimersAsync();

    expect(announcer.messages).toEqual(['Aggiunto: first.pdf', 'Aggiunto: second.pdf']);
  });

  it('uses a custom file removed announcer when removing a single file', async () => {
    const fileRemovedAnnouncer = vi.fn<FileAnnouncer>(file => `Rimosso: ${file.name}`);
    const resume = createFile('resume.pdf');
    const { locator, announcer } = await mountFileUpload({
      value: signal<FileUploadValue | null>(resume),
      fileRemovedAnnouncer
    });

    await locator.getByRole('button', { name: 'Remove file resume.pdf' }).click();

    expect(fileRemovedAnnouncer).toHaveBeenCalledWith(resume);
    expect(announcer.messages).toEqual(['Rimosso: resume.pdf']);
    await expect
      .element(locator.getByRole('button', { name: 'Remove file resume.pdf' }))
      .not.toBeInTheDocument();
  });

  it('uses a custom file removed announcer when removing from multiple files', async () => {
    const fileRemovedAnnouncer = vi.fn<FileAnnouncer>(file => `Rimosso: ${file.name}`);
    const first = createFile('first.pdf');
    const second = createFile('second.pdf');
    const { locator, announcer } = await mountFileUpload({
      value: signal<FileUploadValue | null>([first, second]),
      fileRemovedAnnouncer
    });

    await locator.getByRole('button', { name: 'Remove file first.pdf' }).click();

    expect(fileRemovedAnnouncer).toHaveBeenCalledWith(first);
    expect(announcer.messages).toEqual(['Rimosso: first.pdf']);
    await expect
      .element(locator.getByRole('button', { name: 'Remove file first.pdf' }))
      .not.toBeInTheDocument();
    await expect
      .element(locator.getByRole('button', { name: 'Remove file second.pdf' }))
      .toBeInTheDocument();
  });

  it('reacts to a changed file added announcer', async () => {
    const fileAddedAnnouncer = signal<FileAnnouncer>(file => `Primo: ${file.name}`);
    const name = signal('allegati');
    const { locator, announcer } = await mountFileUpload({ fileAddedAnnouncer, name });
    const report = createFile('report.pdf');

    fileAddedAnnouncer.set(file => `Secondo: ${file.name}`);
    name.set('report');

    // The name attribute proves the input change reached the component before selecting.
    await expect.element(locator).toHaveAttribute('name', 'report');

    const button = uploadButtonOf(locator);

    dropFiles(button, report);

    expect(announcer.messages).toEqual(['Secondo: report.pdf']);
  });

  it('ignores selection changes when disabled', async () => {
    const existing = createFile('existing.pdf');
    const next = createFile('next.pdf');
    const { locator, announcer } = await mountFileUpload({
      value: signal<FileUploadValue | null>(existing),
      disabled: signal(true)
    });
    const button = uploadButtonOf(locator);

    await expect
      .element(locator.getByRole('button', { name: 'Remove file existing.pdf' }))
      .toBeInTheDocument();

    dropFiles(button, next);

    await expect
      .element(locator.getByRole('button', { name: 'Remove file existing.pdf' }))
      .toBeInTheDocument();
    await expect
      .element(locator.getByRole('button', { name: 'Remove file next.pdf' }))
      .not.toBeInTheDocument();
    expect(announcer.messages).toEqual([]);
  });

  it('removes a single selected file and announces it', async () => {
    const resume = createFile('resume.pdf');
    const { locator, announcer } = await mountFileUpload({
      value: signal<FileUploadValue | null>(resume)
    });

    await locator.getByRole('button', { name: 'Remove file resume.pdf' }).click();

    await expect
      .element(locator.getByRole('button', { name: 'Remove file resume.pdf' }))
      .not.toBeInTheDocument();
    expect(announcer.messages).toEqual(['File removed: resume.pdf']);
  });

  it('removes one file from multiple mode and keeps the others', async () => {
    const first = createFile('first.pdf');
    const second = createFile('second.pdf');
    const { locator, announcer } = await mountFileUpload({
      value: signal<FileUploadValue | null>([first, second])
    });

    await locator.getByRole('button', { name: 'Remove file first.pdf' }).click();

    await expect
      .element(locator.getByRole('button', { name: 'Remove file first.pdf' }))
      .not.toBeInTheDocument();
    await expect
      .element(locator.getByRole('button', { name: 'Remove file second.pdf' }))
      .toBeInTheDocument();
    expect(announcer.messages).toEqual(['File removed: first.pdf']);
  });

  it('clears multiple mode when removing the last file', async () => {
    const onlyFile = createFile('only.pdf');
    const { locator, announcer } = await mountFileUpload({
      value: signal<FileUploadValue | null>([onlyFile])
    });

    await locator.getByRole('button', { name: 'Remove file only.pdf' }).click();

    await expect
      .element(locator.getByRole('button', { name: 'Remove file only.pdf' }))
      .not.toBeInTheDocument();
    expect(announcer.messages).toEqual(['File removed: only.pdf']);
  });

  it('ignores removal when disabled', async () => {
    const locked = createFile('locked.pdf');
    const { locator, announcer } = await mountFileUpload({
      value: signal<FileUploadValue | null>(locked),
      disabled: signal(true)
    });
    const removeButton = locator.getByRole('button', { name: 'Remove file locked.pdf' });

    await expect.element(removeButton).toBeDisabled();

    removeButton.element().dispatchEvent(new MouseEvent('click', { bubbles: true }));

    await expect.element(removeButton).toBeInTheDocument();
    expect(announcer.messages).toEqual([]);
  });

  it('focuses the upload button via the form control contract', async () => {
    const { locator, componentClassInstance: component } = await mountFileUpload();

    component.focus({ preventScroll: true });

    await expect.element(locator.getByRole('button')).toHaveFocus();
  });

  it('emits touch when the upload button blurs', async () => {
    const { locator, touchSpy } = await mountFileUpload();
    const uploadButton = locator.getByRole('button');

    await userEvent.tab();
    await expect.element(uploadButton).toHaveFocus();

    await userEvent.tab();

    expect(touchSpy).toHaveBeenCalledOnce();
  });

  it('removes a rendered chip when its remove button is clicked', async () => {
    const report = createFile('report.pdf');
    const { locator, announcer } = await mountFileUpload({
      multiple: signal(true),
      value: signal<FileUploadValue | null>([report])
    });

    await locator.getByRole('button', { name: 'Remove file report.pdf' }).click();

    await expect
      .element(locator.getByRole('button', { name: 'Remove file report.pdf' }))
      .not.toBeInTheDocument();
    expect(announcer.messages).toEqual(['File removed: report.pdf']);
  });
});
