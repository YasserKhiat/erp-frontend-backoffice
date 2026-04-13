import type { InputHTMLAttributes, ReactNode } from 'react';
import { forwardRef } from 'react';
import './Input.css';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, icon, className = '', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className={`input-field ${error ? 'input-field--error' : ''} ${className}`}>
        {label && (
          <label htmlFor={inputId} className="input-field__label">
            {label}
          </label>
        )}
        <div className="input-field__wrapper">
          {icon && <span className="input-field__icon">{icon}</span>}
          <input
            ref={ref}
            id={inputId}
            className={`input-field__input ${icon ? 'input-field__input--with-icon' : ''}`}
            {...props}
          />
        </div>
        {error && <span className="input-field__error">{error}</span>}
        {hint && !error && <span className="input-field__hint">{hint}</span>}
      </div>
    );
  },
);

Input.displayName = 'Input';
