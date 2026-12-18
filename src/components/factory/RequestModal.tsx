"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Building2, CircleAlert, MapPin, Send } from "lucide-react";

import { AvailabilityBadge, ConditionBadge, VerificationBadge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { FormField } from "@/components/common/FormField";
import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { FACTORY_ROUTES } from "@/constants/routes";
import { createDemoRequest } from "@/lib/demoFactoryData";
import { getErrorMessage, isApiClientError } from "@/lib/errors";
import { formatMoney, formatNumber } from "@/lib/formatters";
import { partSupplier } from "@/lib/partShape";
import { requestSchema, type RequestFormValues } from "@/lib/validators";
import { useAuth } from "@/providers/AuthProvider";
import * as requestService from "@/services/request.service";
import type { PartView, RequestView } from "@/types";

export interface RequestModalProps {
  part: PartView | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (created: RequestView) => void;
}

function defaultDeliveryLocation(
  factoryProfile: ReturnType<typeof useAuth>["factoryProfile"],
): string {
  if (!factoryProfile) return "";
  return [
    factoryProfile.companyName,
    factoryProfile.address,
    factoryProfile.city,
    factoryProfile.state,
    factoryProfile.pinCode,
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * Procurement RequestModal (section 7.2): creates a SparePartRequest for the
 * selected part with quantity, optional target unit price, delivery address,
 * required delivery date and additional notes.
 */
export function RequestModal({ part, open, onOpenChange, onSuccess }: RequestModalProps) {
  const router = useRouter();
  const { factoryProfile, isDemo } = useAuth();
  const { toast } = useToast();
  const [rootError, setRootError] = React.useState<string | null>(null);

  const supplier = part ? partSupplier(part) : null;
  const minQty = Math.max(1, part?.minimumOrderQuantity ?? 1);
  const initialDelivery = React.useMemo(
    () => defaultDeliveryLocation(factoryProfile),
    [factoryProfile],
  );

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RequestFormValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      sparePartId: part?._id ?? "",
      quantity: minQty,
      targetPrice: undefined,
      deliveryLocation: initialDelivery,
      requiredDeliveryDate: "",
      additionalRequirements: "",
    },
  });

  React.useEffect(() => {
    if (!open || !part) return;
    queueMicrotask(() => setRootError(null));
    reset({
      sparePartId: part._id,
      quantity: Math.max(1, part.minimumOrderQuantity || 1),
      targetPrice: undefined,
      deliveryLocation: initialDelivery,
      requiredDeliveryDate: "",
      additionalRequirements: "",
    });
  }, [open, part, initialDelivery, reset]);

  const watchedQty = useWatch({ control, name: "quantity" });
  const watchedTargetPrice = useWatch({ control, name: "targetPrice" });
  const effectiveQty = Number.isFinite(Number(watchedQty)) && Number(watchedQty) > 0 ? Number(watchedQty) : 0;
  const effectiveUnitPrice =
    typeof watchedTargetPrice === "number" && Number.isFinite(watchedTargetPrice) && watchedTargetPrice > 0
      ? watchedTargetPrice
      : (part?.price ?? 0);
  const estimatedTotal = effectiveQty * effectiveUnitPrice;

  const onSubmit = handleSubmit(async (values) => {
    if (!part) return;
    setRootError(null);

    if (values.quantity < minQty) {
      setError("quantity", {
        type: "manual",
        message: `Minimum order quantity for this listing is ${minQty}.`,
      });
      return;
    }

    const payload = {
      sparePartId: part._id,
      quantity: values.quantity,
      ...(typeof values.targetPrice === "number" && !Number.isNaN(values.targetPrice)
        ? { targetPrice: values.targetPrice }
        : {}),
      deliveryLocation: values.deliveryLocation.trim(),
      ...(values.requiredDeliveryDate ? { requiredDeliveryDate: values.requiredDeliveryDate } : {}),
      ...(values.additionalRequirements?.trim()
        ? { additionalRequirements: values.additionalRequirements.trim() }
        : {}),
    };

    try {
      const created = isDemo
        ? createDemoRequest(payload)
        : await requestService.createRequest(payload);

      toast({
        tone: "success",
        title: `Request ${created.requestId} sent`,
        description: `${part.name} (${values.quantity} units) sent to ${supplier?.businessName ?? "supplier"}.`,
        action: {
          label: "View requests",
          onClick: () => router.push(FACTORY_ROUTES.requests),
        },
      });
      onSuccess?.(created);
      onOpenChange(false);
    } catch (error) {
      if (isApiClientError(error)) {
        let mapped = false;
        for (const field of ["quantity", "targetPrice", "deliveryLocation", "requiredDeliveryDate", "additionalRequirements"] as const) {
          const msg = error.fieldErrors[field]?.[0];
          if (msg) {
            setError(field, { type: "server", message: msg });
            mapped = true;
          }
        }
        if (!mapped) setRootError(error.message);
      } else {
        setRootError(getErrorMessage(error, "Could not submit your spare-part request."));
      }
    }
  });

  if (!part) return null;

  const needsConditionBadge = part.condition !== "new" || supplier?.supplierType === "refurbished_used";
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      eyebrow="Procurement request"
      title={part.name}
      description={`Part no. ${part.partNumber}${part.manufacturer ? ` · ${part.manufacturer}` : ""}`}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="factory-request-form"
            loading={isSubmitting}
            loadingText="Sending request…"
            leftIcon={<Send size={14} aria-hidden="true" />}
          >
            Submit request
          </Button>
        </>
      }
    >
      {/* Part & supplier specification strip */}
      <div className="mb-5 rounded-md border border-line bg-paper p-3.5 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <AvailabilityBadge status={part.availabilityStatus} />
              {needsConditionBadge ? (
                <ConditionBadge condition={part.condition} supplierType={supplier?.supplierType} />
              ) : null}
            </div>
            {supplier ? (
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary">
                <Building2 size={13} aria-hidden="true" className="text-ink-faint" />
                <span className="font-semibold text-ink">{supplier.businessName}</span>
                <VerificationBadge status={supplier.verificationStatus} />
                {supplier.city ? (
                  <span className="inline-flex items-center gap-1 text-ink-muted">
                    <MapPin size={12} aria-hidden="true" />
                    {[supplier.city, supplier.state].filter(Boolean).join(", ")}
                  </span>
                ) : null}
              </p>
            ) : null}
          </div>
          <div className="text-left sm:text-right">
            <p className="font-display text-xl font-bold leading-none text-ink">
              {formatMoney(part.price, part.currency)}
              <span className="ml-1 font-sans text-xs font-normal text-ink-muted">/ unit</span>
            </p>
            <p className="spec-label mt-1">
              MOQ {formatNumber(minQty)} · {formatNumber(part.availableQuantity)} available
            </p>
          </div>
        </div>
      </div>

      <form id="factory-request-form" noValidate onSubmit={onSubmit} className="space-y-4">
        <input type="hidden" {...register("sparePartId")} />

        {rootError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-danger-line bg-danger-soft px-3.5 py-2.5 text-sm text-danger"
          >
            <CircleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            <p>{rootError}</p>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            name="quantity"
            label="Quantity required"
            required
            hint={`Minimum order: ${formatNumber(minQty)} unit${minQty === 1 ? "" : "s"}`}
            error={errors.quantity?.message}
          >
            {({ invalid, ...field }) => (
              <input
                {...field}
                {...register("quantity", { valueAsNumber: true })}
                type="number"
                min={minQty}
                step={1}
                className={fieldControlClass({ invalid, className: "font-mono" })}
              />
            )}
          </FormField>

          <FormField
            name="targetPrice"
            label="Target unit price (INR)"
            optional
            hint={`Listed price: ${formatMoney(part.price, part.currency)}`}
            error={errors.targetPrice?.message}
          >
            {({ invalid, ...field }) => (
              <input
                {...field}
                {...register("targetPrice", {
                  setValueAs: (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
                })}
                type="number"
                min={0}
                step="any"
                placeholder={String(part.price)}
                className={fieldControlClass({ invalid, className: "font-mono" })}
              />
            )}
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            name="requiredDeliveryDate"
            label="Required delivery date"
            optional
            error={errors.requiredDeliveryDate?.message}
          >
            {({ invalid, ...field }) => (
              <input
                {...field}
                {...register("requiredDeliveryDate")}
                type="date"
                min={todayIso}
                className={fieldControlClass({ invalid })}
              />
            )}
          </FormField>

          <div className="flex flex-col justify-center rounded-md border border-line-soft bg-paper px-3.5 py-2.5">
            <span className="spec-label">Estimated order value</span>
            <span className="mt-1 font-display text-xl font-bold leading-none text-ink">
              {formatMoney(estimatedTotal, part.currency)}
            </span>
            <span className="mt-1 text-2xs text-ink-muted">
              {effectiveQty > 0
                ? `${formatNumber(effectiveQty)} × ${formatMoney(effectiveUnitPrice, part.currency)}`
                : "Enter quantity to estimate"}
            </span>
          </div>
        </div>

        <FormField
          name="deliveryLocation"
          label="Delivery location"
          required
          hint="Include plot, gate or stores receiving bay details."
          error={errors.deliveryLocation?.message}
        >
          {({ invalid, ...field }) => (
            <input
              {...field}
              {...register("deliveryLocation")}
              type="text"
              placeholder="Plot, gate number, industrial area, city, PIN"
              className={fieldControlClass({ invalid })}
            />
          )}
        </FormField>

        <FormField
          name="additionalRequirements"
          label="Additional requirements"
          optional
          hint="Specify tolerances, test certificates, urgency or compatibility notes."
          error={errors.additionalRequirements?.message}
        >
          {({ invalid, ...field }) => (
            <textarea
              {...field}
              {...register("additionalRequirements")}
              rows={3}
              placeholder="E.g. Need matched belt pair, include batch test report…"
              className={fieldControlClass({ invalid, className: "h-auto py-2" })}
            />
          )}
        </FormField>
      </form>
    </Modal>
  );
}
