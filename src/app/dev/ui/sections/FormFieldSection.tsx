"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button, FormField, fieldControlClass } from "@/components/common";
import { cn } from "@/lib/utils";

import { Panel, Section, wait } from "../bench-ui";

const benchFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your work email.")
    .pipe(z.email("Enter a valid email address, e.g. maintenance@plant.in.")),
  partNumber: z.string().trim().min(2, "Enter the manufacturer part number."),
  quantity: z
    .string()
    .trim()
    .regex(/^[1-9]\d*$/, "Enter a whole quantity of 1 or more."),
  deliveryNotes: z
    .string()
    .trim()
    .refine(
      (value) => value.length === 0 || value.length >= 10,
      "Add at least 10 characters so the supplier can plan dispatch.",
    ),
});

type BenchFormValues = z.infer<typeof benchFormSchema>;

const DEFAULT_VALUES: BenchFormValues = {
  email: "",
  partNumber: "6205-2RS",
  quantity: "10",
  deliveryNotes: "",
};

const ANATOMY = [
  ["Label", "Radix Label.Root, linked to the control id."],
  ["Required / optional", "Asterisk with sr-only text, or a quiet Optional note."],
  ["Control", "Render prop supplies id, name and ARIA attributes."],
  ["Hint", "Helper copy joined into aria-describedby."],
  ["Error", "role=alert in danger tone, same aria-describedby."],
] as const;

export function FormFieldSection() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BenchFormValues>({
    resolver: zodResolver(benchFormSchema),
    defaultValues: DEFAULT_VALUES,
  });
  const [submitted, setSubmitted] = React.useState<BenchFormValues | null>(null);

  const onValid = async (values: BenchFormValues) => {
    await wait(650);
    setSubmitted(values);
    reset(DEFAULT_VALUES);
  };

  return (
    <Section
      id="form-field"
      index="03"
      title="FormField"
      summary="Radix Label · hint · error · ARIA wiring"
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel title="Live validation · React Hook Form + Zod" note="Submit empty to see inline errors">
          <form noValidate onSubmit={handleSubmit(onValid)} className="space-y-5">
            <FormField
              name="email"
              label="Work email"
              required
              hint="Quotation confirmations are sent here."
              error={errors.email?.message}
            >
              {({ invalid, ...field }) => (
                <input
                  {...field}
                  {...register("email")}
                  type="email"
                  autoComplete="email"
                  placeholder="maintenance@plant.in"
                  className={fieldControlClass({ invalid })}
                />
              )}
            </FormField>

            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                name="partNumber"
                label="Manufacturer part number"
                required
                error={errors.partNumber?.message}
              >
                {({ invalid, ...field }) => (
                  <input
                    {...field}
                    {...register("partNumber")}
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    className={cn(fieldControlClass({ invalid }), "part-number")}
                  />
                )}
              </FormField>

              <FormField
                name="quantity"
                label="Quantity"
                required
                hint="Whole units; MOQ applies."
                error={errors.quantity?.message}
              >
                {({ invalid, ...field }) => (
                  <input
                    {...field}
                    {...register("quantity")}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    className={cn(fieldControlClass({ invalid }), "part-number")}
                  />
                )}
              </FormField>
            </div>

            <FormField
              name="deliveryNotes"
              label="Delivery notes"
              optional
              hint="Gate timings, unloading help, or acceptable alternatives."
              error={errors.deliveryNotes?.message}
            >
              {({ invalid, ...field }) => (
                <textarea
                  {...field}
                  {...register("deliveryNotes")}
                  rows={3}
                  placeholder="e.g. Gate 3, unloading bay B — deliveries before 4 pm."
                  className={cn(fieldControlClass({ invalid }), "min-h-24 resize-y")}
                />
              )}
            </FormField>

            <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
              <Button type="submit" loading={isSubmitting} loadingText="Validating…">
                Validate sample form
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  reset(DEFAULT_VALUES);
                  setSubmitted(null);
                }}
              >
                Reset
              </Button>
            </div>
          </form>

          {submitted ? (
            <div
              role="status"
              className="mt-5 rounded-sm border border-verified-line bg-verified-soft/70 px-3.5 py-3"
            >
              <p className="spec-label text-verified">Validation passed · payload ready</p>
              <p className="part-number mt-1.5 break-words text-xs leading-relaxed text-ink-secondary">
                email={submitted.email} · partNumber={submitted.partNumber} · quantity={submitted.quantity}
                {submitted.deliveryNotes ? ` · notes=${submitted.deliveryNotes}` : ""}
              </p>
            </div>
          ) : null}
        </Panel>

        <Panel title="Anatomy" note="Same structure for every control">
          <ol className="divide-y divide-line-soft">
            {ANATOMY.map(([name, description], index) => (
              <li key={name} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
                <span className="part-number w-6 shrink-0 text-2xs text-petrol-700">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">{name}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{description}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-4 space-y-4 border-t border-line-soft pt-4">
            <FormField name="disabledSample" label="Disabled control" hint="Locked while verification is pending.">
              {({ invalid, ...field }) => (
                <input
                  {...field}
                  type="text"
                  readOnly
                  disabled
                  value="SKF 6205-2RS"
                  className={fieldControlClass({ invalid })}
                />
              )}
            </FormField>
            <p className="text-xs leading-relaxed text-ink-muted">
              Pair the render prop with{" "}
              <span className="part-number text-ink-secondary">fieldControlClass({"{"} invalid {"}"})</span>{" "}
              so borders and focus states follow the error state.
            </p>
          </div>
        </Panel>
      </div>
    </Section>
  );
}
