"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";

import { fieldControlClass } from "@/components/common/fieldStyles";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
}

export interface FilterFieldProps {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function FilterField({ label, htmlFor, hint, className, children }: FilterFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="spec-label block text-ink-secondary">
          {label}
        </label>
      ) : (
        <span className="spec-label block text-ink-secondary">{label}</span>
      )}
      {children}
      {hint ? <p className="text-xs leading-snug text-ink-muted">{hint}</p> : null}
    </div>
  );
}

export interface FilterSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  className?: string;
  "aria-label"?: string;
  disabled?: boolean;
}

/** Native select styled to match FormField controls, with a custom chevron. */
export function FilterSelect({
  id,
  value,
  onChange,
  options,
  className,
  disabled,
  "aria-label": ariaLabel,
}: FilterSelectProps) {
  return (
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={ariaLabel}
        disabled={disabled}
        className={cn(fieldControlClass({ className: "appearance-none truncate pr-8" }), className)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
      />
    </div>
  );
}

export interface DebouncedTextInputProps {
  id?: string;
  /** Initial value taken from the URL; remount (via key) to reset the field. */
  defaultValue?: string;
  /** Called with the trimmed value after the visitor pauses or blurs/enters. */
  onCommit: (value: string) => void;
  placeholder?: string;
  delayMs?: number;
  className?: string;
  "aria-label"?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}

/**
 * Local-draft text input that commits to the URL-driven filter state after a
 * short pause, on blur, or on Enter. Keeps typing instant while avoiding a
 * request per keystroke.
 */
export function DebouncedTextInput({
  id,
  defaultValue = "",
  onCommit,
  placeholder,
  delayMs = 400,
  className,
  inputMode,
  "aria-label": ariaLabel,
}: DebouncedTextInputProps) {
  const [draft, setDraft] = React.useState(defaultValue);
  const commitRef = React.useRef(onCommit);
  const lastCommittedRef = React.useRef(defaultValue.trim());

  React.useEffect(() => {
    commitRef.current = onCommit;
  }, [onCommit]);

  const flush = React.useCallback((raw: string) => {
    const next = raw.trim();
    if (next === lastCommittedRef.current) return;
    lastCommittedRef.current = next;
    commitRef.current(next);
  }, []);

  React.useEffect(() => {
    if (draft.trim() === lastCommittedRef.current) return;
    const timer = window.setTimeout(() => flush(draft), delayMs);
    return () => window.clearTimeout(timer);
  }, [draft, delayMs, flush]);

  return (
    <input
      id={id}
      type="text"
      value={draft}
      inputMode={inputMode}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => flush(draft)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          flush(draft);
        }
      }}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={fieldControlClass({ className })}
    />
  );
}

export interface FilterCheckboxProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: React.ReactNode;
}

export function FilterCheckbox({ id, checked, onChange, label }: FilterCheckboxProps) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 shrink-0 cursor-pointer rounded-xs border-line-strong"
      />
      <span>{label}</span>
    </label>
  );
}
