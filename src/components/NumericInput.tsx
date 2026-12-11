import React from 'react';

interface NumericInputProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  placeholder?: string;
  readOnly?: boolean;
}

/**
 * Clean numeric text input:
 * - No browser up/down arrows
 * - Mouse wheel scrolling never alters the value
 * - Allows deleting 0 cleanly to an empty box (calculates as 0)
 */
export const NumericInput: React.FC<NumericInputProps> = ({
  value,
  onChange,
  className = '',
  placeholder = '',
  readOnly = false,
}) => {
  const displayValue = value === 0 ? '' : String(value);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/[^0-9]/g, '');
    if (cleaned === '') {
      onChange(0);
      return;
    }
    onChange(Number(cleaned));
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      readOnly={readOnly}
      value={displayValue}
      placeholder={placeholder}
      onChange={handleChange}
      onWheel={(e) => {
        (e.currentTarget as HTMLInputElement).blur();
      }}
      className={className}
    />
  );
};
