// Labelled select built on Base UI Select: keyboard, typeahead and screen-reader support included.
import { Select } from '@base-ui/react/select';
import { CheckIcon, ChevronDownIcon } from './Icons';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  id: string;
  label: string;
  options: ReadonlyArray<SelectOption>;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  compact?: boolean;
}

export function SelectField({ id, label, options, value, onChange, onBlur, placeholder, error, hint, required, compact }: SelectFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  const items = options.map((option) => ({ value: option.value, label: option.label }));

  return (
    <div className={compact ? 'field field--compact' : 'field'} data-invalid={error ? '' : undefined}>
      <Select.Root
        items={items}
        value={value || null}
        onValueChange={(next) => onChange((next as string | null) ?? '')}
        onOpenChange={(open) => {
          if (!open) onBlur?.();
        }}
      >
        <Select.Label className="field__label">
          {label}
          {required && <span className="field__required" aria-hidden="true"> *</span>}
        </Select.Label>
        {hint && <p className="field__hint" id={hintId}>{hint}</p>}
        <Select.Trigger
          id={id}
          className="select-trigger"
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
        >
          <Select.Value className="select-trigger__value" placeholder={placeholder ?? 'Choose an option'} />
          <Select.Icon className="select-trigger__icon">
            <ChevronDownIcon size={18} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner className="select-positioner" sideOffset={6} alignItemWithTrigger={false}>
            <Select.Popup className="select-popup">
              <Select.List className="select-list">
                {options.map((option) => (
                  <Select.Item key={option.value || 'all'} value={option.value || null} className="select-item">
                    <Select.ItemText>{option.label}</Select.ItemText>
                    <Select.ItemIndicator className="select-item__check">
                      <CheckIcon size={16} strokeWidth={2.25} />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      {error && (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
