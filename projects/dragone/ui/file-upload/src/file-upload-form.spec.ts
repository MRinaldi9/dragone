import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField } from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';
import { userEvent } from 'vitest/browser';

import { FileUpload } from './file-upload';

const createFile = (name: string, content = 'content', type = 'text/plain'): File =>
  new File([content], name, { type, lastModified: 123 });

const dropFiles = (button: HTMLElement, ...files: File[]): void => {
  const dataTransfer = new DataTransfer();

  for (const file of files) {
    dataTransfer.items.add(file);
  }

  button.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
};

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

@Component({
  imports: [FileUpload, FormField],
  template: `<drgn-file-upload [formField]="form.attachments" />`
})
class SignalFormHost {
  readonly isDisabled = signal(false);
  readonly model = signal<{ attachments: File | File[] | null }>({ attachments: null });
  readonly form = form(this.model, path => {
    disabled(path.attachments, { when: () => this.isDisabled() });
  });
}

@Component({
  imports: [FileUpload, ReactiveFormsModule],
  template: `
    <form [formGroup]="formGroup">
      <drgn-file-upload formControlName="attachments" />
    </form>
  `
})
class ReactiveFormHost {
  readonly formGroup = new FormGroup({
    attachments: new FormControl<File | File[] | null>(null)
  });
}

const mountSignalFormHost = async () => {
  const { locator, componentClassInstance: host } = await render(SignalFormHost, {
    providers: [{ provide: LiveAnnouncer, useClass: LiveAnnouncerFake }]
  });

  return { locator, host };
};

const mountReactiveFormHost = async () => {
  const { locator, componentClassInstance: host } = await render(ReactiveFormHost, {
    providers: [{ provide: LiveAnnouncer, useClass: LiveAnnouncerFake }]
  });

  return { locator, host };
};

const uploadButtonOf = (locator: Awaited<ReturnType<typeof mountSignalFormHost>>['locator']) =>
  // The upload trigger is the first button of the template, before the chip list.
  locator.getByRole('button').first().element();

describe('file upload with signal forms', () => {
  it('syncs the form field value to the component', async () => {
    const { locator, host } = await mountSignalFormHost();
    const file = createFile('report.pdf');

    host.form.attachments().value.set(file);

    await expect
      .element(locator.getByRole('button', { name: 'Remove file report.pdf' }))
      .toBeInTheDocument();
  });

  it('updates the form field when a file is selected', async () => {
    const { locator, host } = await mountSignalFormHost();
    const file = createFile('report.pdf');
    const button = uploadButtonOf(locator);

    dropFiles(button, file);

    await expect.poll(() => host.form.attachments().value()).toBe(file);
  });

  it('disables the component when the field is disabled', async () => {
    const existing = createFile('existing.pdf');
    const { locator, host } = await mountSignalFormHost();

    host.form.attachments().value.set(existing);
    await expect
      .element(locator.getByRole('button', { name: 'Remove file existing.pdf' }))
      .toBeInTheDocument();

    host.isDisabled.set(true);

    const uploadButton = locator.getByRole('button').first();
    await expect.element(uploadButton).toBeDisabled();

    dropFiles(uploadButton.element(), createFile('next.pdf'));

    await expect
      .element(locator.getByRole('button', { name: 'Remove file existing.pdf' }))
      .toBeInTheDocument();
    await expect
      .element(locator.getByRole('button', { name: 'Remove file next.pdf' }))
      .not.toBeInTheDocument();
  });

  it('marks the field touched when the component emits touch', async () => {
    const { locator, host } = await mountSignalFormHost();
    const uploadButton = locator.getByRole('button');

    await userEvent.tab();
    await expect.element(uploadButton).toHaveFocus();

    await userEvent.tab();

    await expect.poll(() => host.form.attachments().touched()).toBe(true);
  });
});

describe('file upload with reactive forms', () => {
  it('syncs the form control value to the component', async () => {
    const { locator, host } = await mountReactiveFormHost();
    const file = createFile('report.pdf');

    host.formGroup.controls.attachments.setValue(file);

    await expect
      .element(locator.getByRole('button', { name: 'Remove file report.pdf' }))
      .toBeInTheDocument();
  });

  it('updates the form control when a file is selected', async () => {
    const { locator, host } = await mountReactiveFormHost();
    const file = createFile('report.pdf');
    const button = uploadButtonOf(locator);

    dropFiles(button, file);

    await expect.poll(() => host.formGroup.controls.attachments.value).toBe(file);
  });

  it('disables the component when the form control is disabled', async () => {
    const existing = createFile('existing.pdf');
    const { locator, host } = await mountReactiveFormHost();

    host.formGroup.controls.attachments.setValue(existing);
    await expect
      .element(locator.getByRole('button', { name: 'Remove file existing.pdf' }))
      .toBeInTheDocument();

    host.formGroup.controls.attachments.disable();

    const uploadButton = locator.getByRole('button').first();
    await expect.element(uploadButton).toBeDisabled();

    dropFiles(uploadButton.element(), createFile('next.pdf'));

    await expect
      .element(locator.getByRole('button', { name: 'Remove file existing.pdf' }))
      .toBeInTheDocument();
    await expect
      .element(locator.getByRole('button', { name: 'Remove file next.pdf' }))
      .not.toBeInTheDocument();
  });

  it('marks the control touched when the component emits touch', async () => {
    const { locator, host } = await mountReactiveFormHost();
    const uploadButton = locator.getByRole('button');

    await userEvent.tab();
    await expect.element(uploadButton).toHaveFocus();

    await userEvent.tab();

    await expect.poll(() => host.formGroup.controls.attachments.touched).toBe(true);
  });
});
