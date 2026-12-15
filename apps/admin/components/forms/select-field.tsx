import { Field, Select } from "@kubesec/ui";

/** A labelled select of fixed choices. */
export function SelectField<T extends string>({
  name,
  label,
  hint,
  options,
  optionLabel,
  defaultValue,
  className,
}: {
  name: string;
  label: string;
  hint?: string;
  options: readonly T[];
  optionLabel: (option: T) => string;
  defaultValue?: T;
  className?: string;
}) {
  return (
    <Field label={label} hint={hint} className={className}>
      <Select size="md" name={name} defaultValue={defaultValue}>
        {options.map((option) => (
          <option key={option} value={option}>
            {optionLabel(option)}
          </option>
        ))}
      </Select>
    </Field>
  );
}
