# Signal Forms Adoption — FormValueControl / FormCheckboxControl

Dragone Form Controls integrate with Angular via Signal Forms (`@angular/forms/signals`), not `ControlValueAccessor`. Components implement `FormValueControl<T>` or `FormCheckboxControl` — the contracts for custom controls in Signal Forms. The `ControlValueAccessor` interface is not used.

The interface may be satisfied directly by the Dragone Component (which owns a real `model()`) or by its ng-primitives `hostDirective`. In the installed ng-primitives 0.132.0, primitives publish `InputSignal` + `OutputEmitterRef` pairs (for example, `NgpSelect` exposes the `ngpSelectValue` input and the `ngpSelectValueChange` output); they never publish a `ModelSignal`. Angular detects a custom control from the `value`/`valueChange` or `checked`/`checkedChange` pair, including when the pair is aliased through `hostDirectives`. This is confirmed by Angular's control detection logic and test suite, but it is only the observed mechanism, not a general guarantee: detection alone does not make a Component a working Form Control. Each Component must be verified against a checklist:

1. the pair exists under the `value`/`valueChange` or `checked`/`checkedChange` names after aliasing;
2. the Component exposes a `touch` output;
3. a `[formField]` spec proves the binding.

The installed ng-primitives input types do not satisfy the interfaces on their own: `NgpCheckbox.checked` is `InputSignalWithTransform<boolean | undefined, BooleanInput>` (i.e. `boolean | undefined`) while `FormCheckboxControl` requires `ModelSignal<boolean>`.

Do **not** declare `implements FormValueControl` or `implements FormCheckboxControl` on a Dragone Component whose model comes from a hostDirective once the pair is verified by the checklist above: the interface requires a `ModelSignal`, and a duplicate `model()` would shadow the hostDirective input/output pair. Such a Component relies on the hostDirective pair for Angular's custom-control detection instead.

Dragone prefers to consume the ng-primitives Primitive fully rather than re-implementing its behavior (ADR-0001); that preference outranks a shortcut that would bypass the Primitive. A hostDirective pair is the preferred path once verified, and a missing piece is fixed by composing or upstreaming the Primitive rather than replacing it locally.

A Component that publishes a pair without a `touch` output is not a working Form Control: Signal Forms can never mark the bound field touched, so a wrapping `drgn-form-item` never renders its errors.

The ng-primitives 0.132.0 input/output pairs, the Dragone alias each one is exposed under, and their verification status:

| Primitive       | Input (ng-primitives alias)      | Output (ng-primitives alias)                 | Dragone Component | Dragone alias               | Detected contract     | Verified by                                                                                      |
| --------------- | -------------------------------- | -------------------------------------------- | ----------------- | --------------------------- | --------------------- | ------------------------------------------------------------------------------------------------ |
| `NgpCheckbox`   | `checked` (`ngpCheckboxChecked`) | `checkedChange` (`ngpCheckboxCheckedChange`) | `Checkbox`        | `checked` / `checkedChange` | `FormCheckboxControl` | Verified — `[formField]` spec `checkbox/src/checkbox.spec.ts:12`                                 |
| `NgpSwitch`     | `checked` (`ngpSwitchChecked`)   | `checkedChange` (`ngpSwitchCheckedChange`)   | `Switch`          | `checked` / `checkedChange` | `FormCheckboxControl` | Verified — `[formField]` spec `switch/src/switch.spec.ts:38`                                     |
| `NgpToggle`     | `selected` (`ngpToggleSelected`) | `selectedChange` (`ngpToggleSelectedChange`) | `ChipSelected`    | `checked` / `checkedChange` | `FormCheckboxControl` | Verified — `[formField]` spec `chip/src/chip-selected/chip-selected.spec.ts:94`                  |
| `NgpRadioGroup` | `value` (`ngpRadioGroupValue`)   | `valueChange` (`ngpRadioGroupValueChange`)   | `RadioGroup`      | `value` / `valueChange`     | `FormValueControl`    | Verified — `[formField]` spec `radio/src/radio-group/radio-group.spec.ts:136`                    |
| `NgpSelect`     | `value` (`ngpSelectValue`)       | `valueChange` (`ngpSelectValueChange`)       | `Select`          | `value` / `valueChange`     | `FormValueControl`    | Verified — `[formField]` spec `select/src/select.spec.ts:175`                                    |
| `NgpDatePicker` | `date` (`ngpDatePickerDate`)     | `dateChange` (`ngpDatePickerDateChange`)     | `DatePicker`      | `value` / `valueChange`     | `FormValueControl`    | Verified — `[formField]` spec `date-picker/src/date-picker.spec.ts:147`                          |
| `NgpSelect`     | `value` (`ngpSelectValue`)       | `valueChange` (`ngpSelectValueChange`)       | `DropdownTrigger` | `value` / `valueChange`     | `FormValueControl`    | NOT verified — a Directive with no `touch`, no `focus()` and no `reset()`; no `[formField]` spec |
| `NgpTabset`     | `value` (`ngpTabsetValue`)       | `valueChange` (`ngpTabsetValueChange`)       | `TabContainer`    | `value` / `valueChange`     | `FormValueControl`    | NOT verified — missing `touch` output and no `[formField]` spec                                  |

Three Dragone Components do declare the interface, because they own a real `model()`:

- `Slider` (`@dragone/ui/slider`): `FormValueControl<number>`.
- `Searchbar` (`@dragone/ui/searchbar`): `FormValueControl<string>`.
- `FileUpload` (`@dragone/ui/file-upload`): `FormValueControl<FileUploadValue | null>`.

Accordion and Pagination are deliberately not Form Controls: `Accordion` exposes `value` + `accordionChange` and `Pagination` exposes `page` + `pageChange`, so neither publishes a `valueChange`/`checkedChange` pair and Angular does not detect them as custom controls. This is intentional.

## Inputs banned on a `[formField]` node

`FormField` writes the field-tree state into the bound control, so Angular rejects any binding of the following names on the same element as `[formField]` with `NG8022` / `FORM_FIELD_UNSUPPORTED_BINDING` (-8022), whether it is a property binding, attribute binding, two-way binding, or static attribute: `errors`, `dirty`, `disabled`, `disabledReasons`, `hidden`, `invalid`, `name`, `pending`, `readonly`, `touched`, `max`, `maxLength`, `min`, `minLength`, `pattern`, `required`, `value`, `checked`.

Consume the field tree instead of binding those inputs on the `[formField]` node: for example `disabled(path, ...)`, `readonly(path, ...)`, `min(path, ...)`, and `max(path, ...)` drive the control through its field state. Stories that render a `[formField]` node pass every other argument through the render args and must exclude all banned names declared by their meta from `argsToTemplate`.

The detection gate is `pnpm lint:test:templates`, which runs `ngc -p projects/dragone/ui/tsconfig.spec.json --noEmit` and `ngc -p .storybook/tsconfig.json --noEmit`; `pnpm lint:all` chains it after `lint:docs`.

## Considered Options

- **Signal Forms (chosen)**: `FormValueControl`/`FormCheckboxControl` with `ModelSignal`. Aligns with Angular's modern signal-based forms, no `NgZone` dependency, type-safe, composable with signal validators.
- **ControlValueAccessor (legacy)**: The traditional bridge for custom form controls. Works with both Reactive Forms and template-driven forms, but is imperative, not signal-based, and requires `provideValueAccessor()` boilerplate.
- **Both**: Not supported. Angular explicitly warns against implementing both `ControlValueAccessor` and `FormValueControl`/`FormCheckboxControl` on the same component.

## Consequences

- `ChipSelected` has migrated from `ControlValueAccessor` (via `provideValueAccessor`) to the `FormCheckboxControl` contract through its `NgpToggle` hostDirective pair; the repository contains zero `ControlValueAccessor` / `NG_VALUE_ACCESSOR` / `writeValue` / `registerOnChange` / `registerOnTouched` / `setDisabledState` occurrences.
- Form Controls implement both `touch` (output, emitted on blur) and `touched` (input, receives touched state from the form for UI reflection) per the `FormUiControl` interface.
- Existing `input()` + `output()` patterns can remain when the ng-primitives hostDirective pair is verified for that Component against the checklist above — not every component needs to be rewritten with `model()`.
- Signal Forms controls are compatible with Reactive Forms via `compatForm`, so consumers using `FormGroup`/`FormControl` are not blocked.
