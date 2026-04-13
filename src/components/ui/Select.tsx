import type { SelectHTMLAttributes } from 'react';
import { forwardRef } from 'react';
import './Select.css';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, placeholder, className = '', id, ...props }, ref) => {
    const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className={`select-field ${error ? 'select-field--error' : ''} ${className}`}>
        {label && (
          <label htmlFor={selectId} className="select-field__label">
            {label}
          </label>
        )}
        <select ref={ref} id={selectId} className="select-field__select" {...props}>
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {error && <span className="select-field__error">{error}</span>}
      </div>
    );
  },
);

Select.displayName = 'Select';
