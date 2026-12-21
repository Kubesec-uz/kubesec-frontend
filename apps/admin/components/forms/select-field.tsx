import { Field, Select } from "@kubesec/ui";

/** A labelled select of fixed choices. */
export function SelectField<T extends string>({
  name,
  label,
  hint,
  options,
  optionLabel,
  optionLang,
  defaultValue,
  className,
}: {
  name: string;
  label: string;
  hint?: string;
  options: readonly T[];
  optionLabel: (option: T) => string;
  /** The language of an option's label, when it is not the page's (a language's own name). */
  optionLang?: (option: T) => string;
  defaultValue?: T;
  className?: string;
}) {
  return (
    <Field label={label} hint={hint} className={className}>
      <Select size="md" name={name} defaultValue={defaultValue}>
        {options.map((option) => (
          <option key={option} value={option} lang={optionLang?.(option)}>
            {optionLabel(option)}
          </option>
        ))}
      </Select>
    </Field>
  );
}
