"use client";
import * as React from "react";
import { Label } from "radix-ui";
import { cn } from "@/lib/utils";
/**
 * Accessible form row on Radix Label: label, optional/required marker, hint,
 * error message and automatic aria wiring. Pair with `fieldControlClass()`
 * for native inputs, selects and textareas.
 *
 *   <FormField name="email" label="Work email" required error={errors.email?.message}>
 *     {({ invalid, ...field }) => (
 *       <input {...field} className={fieldControlClass({ invalid })} />
 *     )}
 *   </FormField>
 *
 * `invalid` is a helper flag for `fieldControlClass` — destructure it out before
 * spreading the rest onto a DOM control so it is not written as an attribute.
 */
export function FormField({ name, label, id, required = false, optional = false, hint, error, children, className, labelClassName, }) {
    const reactId = React.useId();
    const safeName = name.replace(/[^a-zA-Z0-9_-]/g, "-") || "field";
    const controlId = id ?? `${reactId}-${safeName}`;
    const hintId = hint ? `${controlId}-hint` : undefined;
    const errorId = error ? `${controlId}-error` : undefined;
    const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;
    const invalid = Boolean(error);
    const control = {
        id: controlId,
        name,
        invalid,
        "aria-invalid": invalid || undefined,
        "aria-describedby": describedBy,
        "aria-required": required || undefined,
    };
    return (<div className={cn("space-y-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label.Root htmlFor={controlId} className={cn("inline-flex items-baseline gap-1 text-sm font-medium text-ink", labelClassName)}>
          {label}
          {required ? (<>
              <span aria-hidden="true" className="text-signal">
                *
              </span>
              <span className="sr-only">(required)</span>
            </>) : null}
        </Label.Root>
        {optional && !required ? <span className="spec-label shrink-0">Optional</span> : null}
      </div>

      <div>{typeof children === "function" ? children(control) : children}</div>

      {hint ? (<p id={hintId} className="text-xs leading-relaxed text-ink-muted">
          {hint}
        </p>) : null}

      {error ? (<p id={errorId} role="alert" className="flex items-start gap-1.5 text-xs font-medium leading-relaxed text-danger">
          <span aria-hidden="true" className="mt-1.5 inline-block size-1.5 shrink-0 rotate-45 bg-danger"/>
          <span>{error}</span>
        </p>) : null}
    </div>);
}
