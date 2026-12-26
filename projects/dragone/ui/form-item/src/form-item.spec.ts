import { Component, input, resource, signal } from '@angular/core';
import {
  disabled,
  form,
  FormField,
  hidden,
  minLength,
  pattern,
  readonly,
  required,
  validate,
  validateAsync
} from '@angular/forms/signals';
import { render } from '@wismaz/vitest-browser-angular';
import { userEvent, type Locator } from 'vitest/browser';

import { Checkbox } from '@dragone/ui/checkbox';
import { InputText, type InputValidity } from '@dragone/ui/input';
import type { StatusType } from '@dragone/ui/utils';

import * as publicApi from '../public-api';
import { FormItemDescription } from './description/form-item-description';
import { FormItemDescriptionTemplate } from './description/form-item-description-template';
import { FormItemError } from './error/form-item-error';
import { FormItemErrorTemplate } from './error/form-item-error-template';
import { FormItem, type FormItemErrorVisibility } from './form-item';
import { FormItemLabel } from './label/form-item-label';
import { FormItemLabelTemplate } from './label/form-item-label-template';

type ConsoleSpy = { mock: { calls: unknown[][] } };

const consoleCallsContaining = (spy: ConsoleSpy, needle: string): unknown[][] =>
  spy.mock.calls.filter(call => call.some(argument => String(argument).includes(needle)));

const resolvedTokenColor = (token: string): string => {
  const probe = document.createElement('span');
  probe.style.setProperty('color', `var(${token})`);
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
};

const follows = (first: HTMLElement, second: HTMLElement): boolean => {
  const position = first.compareDocumentPosition(second);
  const following = Node.DOCUMENT_POSITION_FOLLOWING;
  return position === following || position === following + Node.DOCUMENT_POSITION_CONTAINED_BY;
};

// Focus the control, then move focus away so the form item is marked as touched.
async function touch(control: Locator): Promise<void> {
  await control.click();
  await userEvent.keyboard('{Tab}');
}

@Component({
  imports: [FormItem, FormField],
  template: `
    <drgn-form-item
      data-testid="form-item"
      [label]="label()"
      [description]="description()"
      [inline]="inline()"
    >
      <input data-testid="input" [formField]="form.name" />
    </drgn-form-item>
  `
})
class FormItemHost {
  readonly label = input('Name');
  readonly description = input('Help');
  readonly inline = input(false);
  readonly isDisabled = input(false);
  readonly isReadonly = input(false);
  readonly isHidden = input(false);
  readonly form = form(signal({ name: '' }), schema => {
    required(schema.name, { message: 'Required message' });
    minLength(schema.name, 5, { message: 'Too short message' });
    disabled(schema.name, { when: this.isDisabled });
    readonly(schema.name, { when: this.isReadonly });
    hidden(schema.name, { when: this.isHidden });
  });
}

@Component({
  imports: [FormItem, FormField],
  template: `
    <drgn-form-item data-testid="form-item" label="Name" [errorVisibility]="errorVisibility()">
      <input data-testid="input" [formField]="form.name" />
    </drgn-form-item>
  `
})
class ErrorVisibilityHost {
  readonly errorVisibility = input<FormItemErrorVisibility>('touched');
  readonly form = form(signal({ name: '' }), schema => {
    required(schema.name, { message: 'Required message' });
    minLength(schema.name, 5, { message: 'Too short message' });
  });
}

@Component({
  imports: [FormItem, FormField],
  template: `
    <drgn-form-item data-testid="form-item" label="Name" [drgnStatus]="status()">
      <input data-testid="input" [formField]="form.name" />
    </drgn-form-item>
  `
})
class StatusHost {
  readonly status = input<StatusType>('neutral');
  readonly form = form(signal({ name: '' }), schema => {
    required(schema.name, { message: 'Required message' });
  });
}

@Component({
  imports: [FormItem, FormField],
  template: `
    <drgn-form-item
      data-testid="form-item"
      label="Name"
      description="Help"
      [labelId]="labelId()"
      [descriptionId]="descriptionId()"
    >
      <input data-testid="input" [formField]="form.name" />
    </drgn-form-item>
  `
})
class IdsHost {
  readonly labelId = input<string | undefined>(undefined);
  readonly descriptionId = input<string | undefined>(undefined);
  readonly form = form(signal({ name: '' }), schema => {
    required(schema.name, { message: 'Required message' });
  });
}

@Component({
  imports: [FormItem, FormField],
  template: `
    <drgn-form-item data-testid="form-item-a" description="First help" [label]="labelA()">
      <input data-testid="input-a" [formField]="formA.name" />
    </drgn-form-item>
    <drgn-form-item data-testid="form-item-b" label="Second" description="Second help">
      <input data-testid="input-b" [formField]="formB.name" />
    </drgn-form-item>
  `
})
class TwoFormItemHost {
  readonly labelA = input('First');
  readonly formA = form(signal({ name: '' }), schema => {
    required(schema.name, { message: 'Required message' });
  });
  readonly formB = form(signal({ name: '' }), schema => {
    required(schema.name, { message: 'Required message' });
  });
}

@Component({
  imports: [FormItem, FormField],
  template: `
    <drgn-form-item data-testid="form-item" label="Code">
      <input data-testid="input" [formField]="form.code" />
    </drgn-form-item>
  `
})
class ServerErrorsHost {
  readonly form = form(signal({ code: 'abc' }), schema => {
    validate(schema.code, () => ({ kind: 'server', message: 'first server error' }));
    validate(schema.code, () => ({ kind: 'server', message: 'second server error' }));
  });
}

@Component({
  imports: [FormItem],
  template: `
    <drgn-form-item data-testid="form-item" label="Name" description="Help">
      <input data-testid="plain" />
    </drgn-form-item>
  `
})
class UnboundControlHost {}

@Component({
  imports: [FormItem, FormField],
  template: `
    <drgn-form-item data-testid="form-item" label="Server check">
      <input data-testid="input" [formField]="form.code" />
    </drgn-form-item>
  `
})
class PendingHost {
  readonly checking = input(false);
  readonly gate = input<Promise<void>>();
  readonly form = form(signal({ code: 'draft' }), schema => {
    validateAsync(schema.code, {
      params: context => context.value(),
      when: () => this.checking(),
      factory: params =>
        resource({
          params,
          loader: async () => {
            await this.gate();
            return null;
          }
        }),
      onSuccess: () => null,
      onError: () => null
    });
  });
}

@Component({
  imports: [Checkbox, FormItem, FormField],
  template: `
    <drgn-form-item label="Accept" description="Please accept">
      <drgn-checkbox [formField]="form.accepted" />
    </drgn-form-item>
  `
})
class CheckboxHost {
  readonly form = form(signal({ accepted: false }), schema => {
    required(schema.accepted, { message: 'This field is required' });
  });
}

@Component({
  imports: [FormItem, FormItemErrorTemplate, FormField],
  template: `
    <drgn-form-item label="Name">
      <input data-testid="input" [formField]="form.name" />
      <ng-template let-error drgnTemplate="formItemError">
        <span class="custom-icon">!</span>
        <span class="custom-message">{{ error.message }}</span>
        <span class="custom-kind">{{ error.kind }}</span>
      </ng-template>
    </drgn-form-item>
  `
})
class CustomTemplateHost {
  readonly form = form(signal({ name: '' }), schema => {
    required(schema.name, { message: 'This field is required' });
  });
}

@Component({
  imports: [FormItem, FormItemErrorTemplate, FormField],
  template: `
    <drgn-form-item label="Code">
      <input data-testid="input" [formField]="form.code" />
      <ng-template let-error drgnTemplate="formItemError">
        <span class="custom-icon">!</span>
        <span class="custom-kind">{{ error.kind }}</span>
      </ng-template>
    </drgn-form-item>
  `
})
class MultiErrorHost {
  readonly form = form(signal({ code: '' }), schema => {
    required(schema.code, { message: 'Required message' });
    minLength(schema.code, 5, { message: 'Too short message' });
    pattern(schema.code, /^[A-Z]+$/, { message: 'Uppercase only message' });
  });
}

@Component({
  imports: [FormItemDescription, FormItemError, FormItemLabel],
  template: `
    <!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -- association provided by NgpLabel -->
    <label drgnFormItemLabel id="direct-label">Direct label</label>
    <small drgnFormItemDescription id="direct-description">Direct description</small>
    <span drgnFormItemError ngpErrorValidator="server">Direct error</span>
  `
})
class DirectHost {}

@Component({
  imports: [FormItem, FormField, InputText],
  template: `
    <drgn-form-item data-testid="form-item" label="Name" description="Help">
      <input
        data-testid="input"
        drgnInputText
        [validationState]="validationState()"
        [formField]="form.name"
      />
    </drgn-form-item>
  `
})
class InputTextHost {
  readonly validationState = input<InputValidity | null>(null);
  readonly form = form(signal({ name: '' }), schema => {
    required(schema.name, { message: 'Required message' });
    minLength(schema.name, 5, { message: 'Too short message' });
  });
}

@Component({
  imports: [FormItem, FormField],
  template: `
    <drgn-form-item data-testid="form-item" label="Name">
      <input data-testid="input" [formField]="form.name" />
    </drgn-form-item>
  `
})
class RequiredHost {
  readonly isRequired = input(true);
  readonly form = form(signal({ name: '' }), schema => {
    required(schema.name, { when: () => this.isRequired(), message: 'Required message' });
  });
}

@Component({
  imports: [FormItem, FormField],
  template: `
    <drgn-form-item data-testid="form-item" label="Name">
      <input data-testid="input" aria-labelledby="external-label" [formField]="form.name" />
    </drgn-form-item>
  `
})
class ForeignLabelledByHost {
  readonly form = form(signal({ name: '' }), schema => {
    required(schema.name, { message: 'Required message' });
  });
}

async function mountFormItem() {
  const label = signal('Name');
  const description = signal('Help');
  const inline = signal(false);
  const isDisabled = signal(false);
  const isReadonly = signal(false);
  const isHidden = signal(false);

  const { locator } = await render(FormItemHost, {
    inputs: { label, description, inline, isDisabled, isReadonly, isHidden }
  });

  return {
    locator,
    label,
    description,
    inline,
    isDisabled,
    isReadonly,
    isHidden,
    formItem: locator.getByTestId('form-item'),
    input: locator.getByTestId('input')
  };
}

describe(FormItem, () => {
  describe('form-item contract seam 4: private components', () => {
    it('keeps id and validator inputs usable on direct label, description and error usage', async () => {
      const { locator } = await render(DirectHost);

      await expect
        .element(locator.getByText('Direct label', { exact: true }))
        .toHaveAttribute('id', 'direct-label');
      await expect
        .element(locator.getByText('Direct description', { exact: true }))
        .toHaveAttribute('id', 'direct-description');
      await expect.element(locator.getByText('Direct error', { exact: true })).toBeInTheDocument();
    });
  });

  describe('form-item contract seam 5: exported template directives', () => {
    it('renders the custom label template in place of the label text inside the form item label', async () => {
      @Component({
        imports: [FormItem, FormItemLabelTemplate, FormField],
        template: `
          <drgn-form-item data-testid="form-item" label="Name">
            <ng-template drgnTemplate="formItemLabel" let-label>Projected {{ label }}</ng-template>
            <input data-testid="input" [formField]="form.name" />
          </drgn-form-item>
        `
      })
      class LabelTemplateHost {
        readonly form = form(signal({ name: '' }), schema => {
          minLength(schema.name, 5, { message: 'Too short message' });
        });
      }

      const { locator } = await render(LabelTemplateHost);

      await expect
        .element(locator.getByTestId('form-item-label'))
        .toHaveTextContent('Projected Name');
    });

    it('renders the custom description template in place of the description text inside the form item description', async () => {
      @Component({
        imports: [FormItem, FormItemDescriptionTemplate, FormField],
        template: `
          <drgn-form-item data-testid="form-item" label="Name" description="Help">
            <ng-template drgnTemplate="formItemDescription" let-description
              >Projected {{ description }}</ng-template
            >
            <input data-testid="input" [formField]="form.name" />
          </drgn-form-item>
        `
      })
      class DescriptionTemplateHost {
        readonly form = form(signal({ name: '' }), schema => {
          minLength(schema.name, 5, { message: 'Too short message' });
        });
      }

      const { locator } = await render(DescriptionTemplateHost);

      await expect
        .element(locator.getByTestId('form-item-description'))
        .toHaveTextContent('Projected Help');
    });

    it('replaces the default error message with the projected template', async () => {
      const { locator } = await render(CustomTemplateHost);
      await touch(locator.getByTestId('input'));

      const alert = locator.getByRole('alert');
      await expect.element(alert).toMatchTextContent('!');
      await expect
        .poll(() => alert.getByText('This field is required', { exact: true }).elements().length)
        .toBe(1);
      await expect.poll(() => alert.getByText('!', { exact: true }).elements().length).toBe(1);
    });

    it('exposes kind and message in the template context', async () => {
      const { locator } = await render(CustomTemplateHost);
      await touch(locator.getByTestId('input'));

      await expect
        .element(locator.getByRole('alert').getByText('required', { exact: true }))
        .toBeInTheDocument();
    });
  });

  describe('form-item contract seam 6: public API', () => {
    it('exports the four public symbols and keeps the private directives out', () => {
      expect(publicApi).toHaveProperty('FormItem');
      expect(publicApi).toHaveProperty('FormItemErrorTemplate');
      expect(publicApi).toHaveProperty('FormItemLabelTemplate');
      expect(publicApi).toHaveProperty('FormItemDescriptionTemplate');
      expect(publicApi).not.toHaveProperty('Field');
      expect(publicApi).not.toHaveProperty('FormItemLabel');
      expect(publicApi).not.toHaveProperty('FormItemDescription');
      expect(publicApi).not.toHaveProperty('FormItemError');
    });
  });

  describe('form-item contract seam 7: generated id prefixes', () => {
    it('uses the drgn-form-item prefixes on the rendered label, description and errors', async () => {
      const labelA = signal('First');
      const { locator } = await render(TwoFormItemHost, { inputs: { labelA } });

      const labels = locator.getByTestId('form-item-label').elements();
      expect(labels).toHaveLength(2);
      expect(labels[0].id).toMatch(/^drgn-form-item-label-/);
      expect(labels[1].id).toMatch(/^drgn-form-item-label-/);
      expect(labels[1].id).not.toBe(labels[0].id);

      const descriptions = locator.getByTestId('form-item-description').elements();
      expect(descriptions).toHaveLength(2);
      expect(descriptions[0].id).toMatch(/^drgn-form-item-description-/);
      expect(descriptions[1].id).not.toBe(descriptions[0].id);

      labelA.set('Renamed');
      await expect
        .poll(() => locator.getByTestId('form-item-label').elements()[0]?.textContent ?? '')
        .toContain('Renamed');
      expect(locator.getByTestId('form-item-label').elements()[0].id).toBe(labels[0].id);
    });

    it('stamps the generated errors container id', async () => {
      const { locator, input } = await mountFormItem();
      await touch(input);

      const errorsContainer = locator.getByTestId('form-item-errors');
      await expect.element(errorsContainer).toBeInTheDocument();
      expect(errorsContainer.element().id).toMatch(/^drgn-form-item-errors-/);
    });
  });

  describe('form-item contract seam 8: dev-only warning text', () => {
    it('warns with the drgn-form-item wording when no formField control is projected', async () => {
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      onTestFinished(() => {
        vi.restoreAllMocks();
      });

      await render(UnboundControlHost);

      expect(
        consoleCallsContaining(
          consoleWarn,
          'A drgn-form-item expects a projected control with a [formField] binding.'
        )
      ).toHaveLength(1);
    });
  });

  describe('form-item contract seam 14: preserved behaviour', () => {
    it('renders both server errors in one errors container without a duplicate-key error', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      onTestFinished(() => {
        vi.restoreAllMocks();
      });

      const { locator } = await render(ServerErrorsHost);
      await touch(locator.getByTestId('input'));

      const container = locator.getByTestId('form-item-errors');
      await expect.element(container).toBeInTheDocument();
      await expect.element(container).toHaveAttribute('role', 'alert');
      await expect.poll(() => locator.getByTestId('form-item-error').elements()).toHaveLength(2);

      const errorNodes = locator.getByTestId('form-item-error').elements();
      expect(container.element().contains(errorNodes[0])).toBe(true);
      expect(container.element().contains(errorNodes[1])).toBe(true);
      await expect
        .element(locator.getByText('first server error', { exact: false }))
        .toBeInTheDocument();
      await expect
        .element(locator.getByText('second server error', { exact: false }))
        .toBeInTheDocument();
      expect(consoleCallsContaining(consoleError, 'NG0955')).toEqual([]);
      expect(consoleCallsContaining(consoleWarn, 'NG0955')).toEqual([]);
    });

    it('renders label and description, skips errors and logs one Logger warning', async () => {
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      onTestFinished(() => {
        vi.restoreAllMocks();
      });

      const { locator } = await render(UnboundControlHost);

      await expect.element(locator.getByTestId('form-item-label')).toHaveTextContent('Name');
      await expect.element(locator.getByTestId('form-item-description')).toHaveTextContent('Help');
      await expect.element(locator.getByRole('alert')).not.toBeInTheDocument();
      await expect.element(locator.getByTestId('form-item-errors')).not.toBeInTheDocument();
      expect(consoleCallsContaining(consoleWarn, '[Dragone UI]')).toHaveLength(1);
    });

    it('keeps DOM and visual order and applies the horizontal container styles', async () => {
      const { locator, inline, formItem } = await mountFormItem();

      await expect.element(formItem).toHaveAttribute('data-control-layout', 'vertical');

      inline.set(true);

      await expect.element(formItem).toHaveAttribute('data-control-layout', 'horizontal');

      const label = locator.getByTestId('form-item-label');
      const control = locator.getByTestId('form-item-control');
      const description = locator.getByTestId('form-item-description');

      expect(follows(label.element() as HTMLElement, control.element() as HTMLElement)).toBe(true);
      expect(follows(control.element() as HTMLElement, description.element() as HTMLElement)).toBe(
        true
      );

      expect(
        [label, control, description].map(entry => getComputedStyle(entry.element()).order)
      ).toEqual(['0', '0', '0']);

      const visualX = [label, control, description].map(
        entry => entry.element().getBoundingClientRect().x
      );
      expect([visualX[0] <= visualX[1], visualX[1] <= visualX[2]]).toEqual([true, true]);

      const container = control.element().parentElement as HTMLElement;
      expect(getComputedStyle(container).flexDirection).toBe('row');
      expect(getComputedStyle(container).alignItems).toBe('center');
      expect(getComputedStyle(container).columnGap).toBe('16px');
    });

    it('keeps errors out while the field is untouched and reveals them on touch', async () => {
      const { locator, formItem, input } = await mountFormItem();

      await expect.element(formItem).not.toHaveAttribute('data-touched');
      await expect.element(formItem).toHaveAttribute('data-invalid');
      await expect.element(input).not.toHaveAttribute('aria-invalid', 'true');
      await expect.element(locator.getByRole('alert')).not.toBeInTheDocument();

      await touch(input);

      await expect.element(formItem).toHaveAttribute('data-touched');
      await expect.element(input).toHaveAttribute('aria-invalid', 'true');
      const alert = locator.getByRole('alert');
      await expect.element(alert).toBeInTheDocument();
      await expect.element(alert).toHaveTextContent('Required message');
    });

    it('reveals errors for a dirty untouched field when errorVisibility is dirty', async () => {
      const errorVisibility = signal<FormItemErrorVisibility>('dirty');
      const { locator } = await render(ErrorVisibilityHost, { inputs: { errorVisibility } });
      const formItem = locator.getByTestId('form-item');

      await locator.getByTestId('input').fill('abc');

      await expect.element(formItem).toHaveAttribute('data-dirty');
      await expect.element(formItem).not.toHaveAttribute('data-touched');
      const alert = locator.getByRole('alert');
      await expect.element(alert).toBeInTheDocument();
      await expect.element(alert).toHaveTextContent('Too short message');
    });

    it('reveals errors while pristine when errorVisibility is always', async () => {
      const errorVisibility = signal<FormItemErrorVisibility>('always');
      const { locator } = await render(ErrorVisibilityHost, { inputs: { errorVisibility } });
      const formItem = locator.getByTestId('form-item');

      await expect.element(formItem).toHaveAttribute('data-invalid');
      await expect.element(formItem).not.toHaveAttribute('data-touched');
      const alert = locator.getByRole('alert');
      await expect.element(alert).toBeInTheDocument();
      await expect.element(alert).toHaveTextContent('Required message');
    });

    it('marks the host pending, keeps the error block out and declares the pending style', async () => {
      // The async check starts after mount so render() can reach stability: the open gate keeps
      // the resource loading, and onTestFinished closes it even when an assertion fails first.
      let openGate: (() => void) | undefined;
      const gate = new Promise<void>(resolve => {
        openGate = resolve;
      });
      onTestFinished(() => openGate?.());

      const checking = signal(false);
      const { locator } = await render(PendingHost, { inputs: { checking, gate } });
      const formItem = locator.getByTestId('form-item');

      await expect.element(formItem).not.toHaveAttribute('data-pending');
      await expect.element(formItem).not.toHaveAttribute('aria-busy');

      checking.set(true);

      await expect.element(formItem).toHaveAttribute('data-pending');
      await expect.element(formItem).toHaveAttribute('aria-busy', 'true');
      await expect.element(locator.getByRole('alert')).not.toBeInTheDocument();
      await expect.element(locator.getByTestId('form-item-errors')).not.toBeInTheDocument();

      openGate?.();

      await expect.element(formItem).not.toHaveAttribute('data-pending');
      await expect.element(formItem).not.toHaveAttribute('aria-busy');
    });

    it('marks the host disabled and dims the label with the disabled token', async () => {
      const { locator, formItem, isDisabled } = await mountFormItem();

      await expect.element(formItem).not.toHaveAttribute('data-disabled');
      const label = locator.getByTestId('form-item-label');

      isDisabled.set(true);

      await expect.element(formItem).toHaveAttribute('data-disabled');
      expect(getComputedStyle(label.element()).color).toBe(
        resolvedTokenColor('--drgn-form-item-label-color-disabled')
      );
      expect(getComputedStyle(label.element()).color).not.toBe(
        resolvedTokenColor('--drgn-form-item-label-color')
      );
    });

    it('marks the host readonly', async () => {
      const { formItem, isReadonly } = await mountFormItem();

      await expect.element(formItem).not.toHaveAttribute('data-readonly');

      isReadonly.set(true);

      await expect.element(formItem).toHaveAttribute('data-readonly');
    });

    it('applies the hidden attribute and drops the form item from the accessibility tree', async () => {
      const { locator, formItem, isHidden } = await mountFormItem();

      await expect.element(locator.getByRole('textbox')).toBeInTheDocument();

      isHidden.set(true);

      await expect.element(formItem).toHaveAttribute('hidden');
      await expect.element(locator.getByRole('textbox')).not.toBeInTheDocument();
    });

    it('renders the required marker as an aria-hidden span inside the label', async () => {
      const { locator } = await render(CheckboxHost);

      const marker = locator.getByText('*', { exact: true });
      await expect.element(marker).toHaveAttribute('aria-hidden', 'true');
      expect(locator.getByTestId('form-item-label').element().contains(marker.element())).toBe(
        true
      );
    });

    it('keeps the label accessible name clean', async () => {
      const { locator } = await render(CheckboxHost);

      await expect.element(locator.getByRole('checkbox', { name: 'Accept' })).toBeInTheDocument();
    });

    it('keeps the control required semantics from Signal Forms', async () => {
      const { locator } = await mountFormItem();

      await expect.element(locator.getByRole('textbox')).toHaveAttribute('aria-required', 'true');
    });

    it('associates the text control with the form item label', async () => {
      const { locator } = await mountFormItem();

      await expect.element(locator.getByRole('textbox', { name: 'Name' })).toBeInTheDocument();
      expect(locator.getByTestId('input').element().getAttribute('aria-labelledby')).toContain(
        locator.getByTestId('form-item-label').element().id
      );
    });

    it('applies labelId and descriptionId to the label and description elements', async () => {
      const labelId = signal<string | undefined>('fixed-label-id');
      const descriptionId = signal<string | undefined>('fixed-description-id');
      const { locator } = await render(IdsHost, { inputs: { labelId, descriptionId } });

      await expect
        .element(locator.getByTestId('form-item-label'))
        .toHaveAttribute('id', 'fixed-label-id');
      await expect
        .element(locator.getByTestId('form-item-description'))
        .toHaveAttribute('id', 'fixed-description-id');
    });

    it('plays animate.leave on the errors container before it is removed', async () => {
      const { locator, input } = await mountFormItem();

      await touch(input);

      const alert = locator.getByRole('alert');
      await expect.element(alert).toBeInTheDocument();
      await expect.element(alert).toHaveAttribute('animate.leave', 'error-leave');

      await input.fill('Valid name');

      await expect.element(alert).not.toBeInTheDocument();
    });

    it('reflects drgnStatus on the host and omits data-status for neutral', async () => {
      const status = signal<StatusType>('neutral');
      const { locator } = await render(StatusHost, { inputs: { status } });
      const formItem = locator.getByTestId('form-item');

      await expect.element(formItem).not.toHaveAttribute('data-status');

      status.set('danger');

      await expect.element(formItem).toHaveAttribute('data-status', 'danger');
    });

    it('associates the error with the control via aria-describedby', async () => {
      const { locator } = await render(CheckboxHost);
      const checkbox = locator.getByRole('checkbox');
      // Toggle twice so the value ends up invalid (false) again
      await checkbox.click();
      await checkbox.click();
      await userEvent.keyboard('{Tab}');

      const description = locator.getByText('Please accept');
      const error = locator.getByRole('alert').getByText('This field is required');
      await expect.element(description).toBeInTheDocument();
      await expect.element(error).toBeInTheDocument();

      await expect
        .element(checkbox)
        .toHaveAttribute('aria-describedby', `${description.element().id} ${error.element().id}`);
    });

    it('describes the text control with the errors container and names the live region', async () => {
      const { locator, input } = await mountFormItem();
      await touch(input);

      const errorsContainer = locator.getByTestId('form-item-errors');
      await expect.element(errorsContainer).toBeInTheDocument();
      await expect.element(errorsContainer).toHaveAttribute('id');
      await expect
        .poll(() => input.element().getAttribute('aria-describedby') ?? '')
        .toContain(errorsContainer.element().id);
      await expect.element(locator.getByRole('alert', { name: /.+/ })).toBeInTheDocument();
    });

    it('renders one instance per error when multiple validators fail', async () => {
      const { locator } = await render(MultiErrorHost);
      const input = locator.getByTestId('input');
      // "abc" is non-empty (required passes) but too short and lowercase
      await input.fill('abc');
      await userEvent.keyboard('{Tab}');

      const alert = locator.getByRole('alert');
      await expect.element(alert).toBeInTheDocument();
      await expect.poll(() => alert.getByText('!', { exact: true }).elements().length).toBe(2);
      await expect
        .poll(() =>
          alert
            .getByText(/^(minLength|pattern)$/)
            .elements()
            .map(element => element.textContent?.trim())
        )
        .toEqual(['minLength', 'pattern']);
      await expect.poll(() => alert.elements().length).toBe(1);
    });

    it('drops the errors container from the control aria-describedby once the field becomes valid', async () => {
      const { locator, input } = await mountFormItem();
      await touch(input);

      const errorsContainer = locator.getByTestId('form-item-errors');
      await expect.element(errorsContainer).toBeInTheDocument();
      const errorsId = errorsContainer.element().id;
      const descriptionId = locator.getByTestId('form-item-description').element().id;
      await expect
        .poll(() => input.element().getAttribute('aria-describedby') ?? '')
        .toContain(errorsId);

      await input.fill('Valid name');

      await expect.element(errorsContainer).not.toBeInTheDocument();
      await expect
        .poll(() => input.element().getAttribute('aria-describedby') ?? '')
        .toBe(descriptionId);
    });
  });

  describe('form-item contract seam 20: InputText and formField conflict', () => {
    it('keeps a single stable id on the InputText control', async () => {
      const { locator } = await render(InputTextHost);
      const control = locator.getByTestId('input');
      const initialId = control.element().getAttribute('id') ?? '';

      expect(initialId).not.toBe('');
      expect(initialId.trim().split(/\s+/)).toHaveLength(1);

      await touch(control);

      expect(control.element().getAttribute('id')).toBe(initialId);
      expect((control.element().getAttribute('id') ?? '').trim().split(/\s+/)).toHaveLength(1);
    });

    it('keeps aria-invalid reflecting the bound field state', async () => {
      const validationState = signal<InputValidity | null>(null);
      const { locator } = await render(InputTextHost, { inputs: { validationState } });
      const control = locator.getByTestId('input');

      await expect.element(control).not.toHaveAttribute('aria-invalid', 'true');

      await touch(control);

      await expect.element(control).toHaveAttribute('aria-invalid', 'true');

      await control.fill('Valid name');

      await expect.element(control).not.toHaveAttribute('aria-invalid', 'true');
    });

    it('does not advertise aria-invalid from InputText.validationState alone', async () => {
      const validationState = signal<InputValidity | null>('invalid');
      const { locator } = await render(InputTextHost, { inputs: { validationState } });
      const control = locator.getByTestId('input');

      await expect.element(control).toHaveAttribute('data-validation', 'invalid');
      await expect.element(control).not.toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('form-item contract seam 21: Dragone styling on the story control', () => {
    it('gives the InputText control the typography class and exposes data-validation', async () => {
      const validationState = signal<InputValidity | null>(null);
      const { locator } = await render(InputTextHost, { inputs: { validationState } });
      const control = locator.getByTestId('input');

      expect(control.element().classList.contains('drgn-label-md-400')).toBe(true);

      validationState.set('invalid');

      await expect.element(control).toHaveAttribute('data-validation', 'invalid');
    });
  });

  describe('form-item a11y audit finding 1: aria-required mirroring', () => {
    it('sets aria-required on the control while the bound field is required and removes it otherwise', async () => {
      const isRequired = signal(false);
      const { locator } = await render(RequiredHost, { inputs: { isRequired } });
      const control = locator.getByTestId('input');

      await expect.element(control).not.toHaveAttribute('aria-required');

      isRequired.set(true);

      await expect.element(control).toHaveAttribute('aria-required', 'true');

      isRequired.set(false);

      await expect.element(control).not.toHaveAttribute('aria-required');
    });
  });

  describe('form-item a11y audit finding 2: aria-invalid follows rendered errors', () => {
    it('marks the untouched control aria-invalid when errorVisibility renders the errors', async () => {
      const errorVisibility = signal<FormItemErrorVisibility>('always');
      const { locator } = await render(ErrorVisibilityHost, { inputs: { errorVisibility } });
      const control = locator.getByTestId('input');

      await expect.element(locator.getByRole('alert')).toBeInTheDocument();
      await expect.element(control).toHaveAttribute('aria-invalid', 'true');
    });

    it('keeps aria-invalid off an untouched invalid control while no errors render', async () => {
      const errorVisibility = signal<FormItemErrorVisibility>('touched');
      const { locator } = await render(ErrorVisibilityHost, { inputs: { errorVisibility } });
      const control = locator.getByTestId('input');

      await expect.element(locator.getByTestId('form-item')).toHaveAttribute('data-invalid');
      await expect.element(locator.getByRole('alert')).not.toBeInTheDocument();
      await expect.element(control).not.toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('form-item a11y audit finding 3: foreign aria-labelledby', () => {
    it('warns once per instance and skips label association when the control carries a foreign aria-labelledby', async () => {
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      onTestFinished(() => {
        vi.restoreAllMocks();
      });

      const { locator } = await render(ForeignLabelledByHost);
      const control = locator.getByTestId('input');
      const label = locator.getByTestId('form-item-label');

      await expect.element(label).toBeInTheDocument();
      await expect.element(control).toHaveAttribute('aria-labelledby', 'external-label');
      expect(control.element().getAttribute('aria-labelledby')).not.toContain(label.element().id);
      expect(
        consoleCallsContaining(consoleWarn, 'the control defines aria-labelledby')
      ).toHaveLength(1);

      await touch(control);

      expect(
        consoleCallsContaining(consoleWarn, 'the control defines aria-labelledby')
      ).toHaveLength(1);
    });
  });
});
