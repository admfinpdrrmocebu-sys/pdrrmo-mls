'use client';

import React, { useState } from 'react';

export interface RdanaNumberInputProps {
  id?: string;
  ariaLabel?: string;
  value: number;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  onChange: (value: number) => void;
}

/**
 * Digit-only numeric input with no browser spinner arrows and natural backspace
 * support when the value is 0 (empty while typing, reverts to 0 on blur).
 */
export function RdanaNumberInput({
  id,
  ariaLabel,
  value,
  disabled = false,
  placeholder,
  className = '',
  onChange,
}: RdanaNumberInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));

  const displayValue = isFocused ? draft : String(value);

  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      aria-label={ariaLabel}
      disabled={disabled}
      placeholder={placeholder}
      value={displayValue}
      onFocus={() => {
        setIsFocused(true);
        setDraft(String(value));
      }}
      onChange={(e) => {
        const raw = e.target.value.replace(/\D/g, '');
        if (raw === '') {
          setDraft('');
          onChange(0);
          return;
        }
        const cleaned = raw.replace(/^0+(?=\d)/, '');
        setDraft(cleaned);
        const parsed = parseInt(cleaned, 10);
        onChange(Number.isNaN(parsed) ? 0 : parsed);
      }}
      onBlur={() => {
        setIsFocused(false);
        setDraft(String(value));
      }}
      className={className}
    />
  );
}
