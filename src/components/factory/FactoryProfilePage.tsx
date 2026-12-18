"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Crosshair, Plus, Save, X } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/common/Button";
import { FormField } from "@/components/common/FormField";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { SupplierLocationMap, SupplierMapUnavailable } from "@/components/suppliers/SupplierLocationMap";
import { SUPPLIER_TYPES } from "@/constants/supplierTypes";
import { updateDemoFactoryProfile } from "@/lib/demoFactoryData";
import { getErrorMessage } from "@/lib/errors";
import { latLngFromGeoPoint } from "@/lib/geo";
import { cn } from "@/lib/utils";
import { SUPPLIER_TYPE_VALUES } from "@/lib/validators";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";
import { factoryService } from "@/services";
import type { SupplierType } from "@/types";

import { FactoryPageHeader } from "./FactoryPageHeader";

const profileFormSchema = z.object({
  companyName: z.string().trim().min(2, "Enter the registered company name.").max(120),
  description: z.string().trim().max(1000).optional(),
  contactName: z.string().trim().min(2, "Enter the contact person name.").max(80),
  contactPhone: z
    .string()
    .trim()
    .regex(/^(\+91[-\s]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  address: z.string().trim().min(8, "Enter the full street or MIDC plot address.").max(240),
  city: z.string().trim().min(2, "Enter the city or town.").max(80),
  state: z.string().trim().min(2, "Enter the state.").max(80),
  pinCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code."),
  lng: z.number().min(-180, "Longitude must be between -180 and 180.").max(180),
  lat: z.number().min(-90, "Latitude must be between -90 and 90.").max(90),
  preferredRadiusKm: z.number().int().min(10).max(2000),
  alertLeadDays: z.number().int().min(1).max(90),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

/**
 * Factory Profile page (section 7.6): edits company information, linked
 * industries, plant machinery list, verified address/coordinates and
 * procurement preferences via PUT /factories/profile.
 */
export function FactoryProfilePage() {
  const { user, factoryProfile, isDemo, refreshProfile } = useAuth();
  const { industries } = useIndustry();
  const { toast } = useToast();

  const [selectedIndustryIds, setSelectedIndustryIds] = React.useState<string[]>(
    () => (factoryProfile?.industries ?? []).map((i) => i._id),
  );
  const [machinery, setMachinery] = React.useState<string[]>(() => factoryProfile?.machinery ?? []);
  const [machineryDraft, setMachineryDraft] = React.useState("");
  const [preferredTypes, setPreferredTypes] = React.useState<SupplierType[]>(
    () => factoryProfile?.procurementPreferences?.preferredSupplierTypes ?? [],
  );
  const [locating, setLocating] = React.useState(false);

  const defaultValues = React.useMemo<ProfileFormValues>(() => {
    const coords = latLngFromGeoPoint(factoryProfile?.location);
    return {
      companyName: factoryProfile?.companyName ?? "",
      description: factoryProfile?.description ?? "",
      contactName: user?.name ?? "",
      contactPhone: user?.phone ?? "",
      address: factoryProfile?.address ?? "",
      city: factoryProfile?.city ?? "",
      state: factoryProfile?.state ?? "",
      pinCode: factoryProfile?.pinCode ?? "",
      lng: coords?.lng ?? 78.962,
      lat: coords?.lat ?? 21.106,
      preferredRadiusKm: factoryProfile?.procurementPreferences?.preferredRadiusKm ?? 150,
      alertLeadDays: factoryProfile?.procurementPreferences?.alertLeadDays ?? 14,
    };
  }, [factoryProfile, user]);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues,
  });

  React.useEffect(() => {
    reset(defaultValues);
    queueMicrotask(() => {
      setSelectedIndustryIds((factoryProfile?.industries ?? []).map((i) => i._id));
      setMachinery(factoryProfile?.machinery ?? []);
      setPreferredTypes(factoryProfile?.procurementPreferences?.preferredSupplierTypes ?? []);
    });
  }, [defaultValues, factoryProfile, reset]);

  const [watchedLat, watchedLng, watchedCompany, watchedAddress, watchedCity, watchedState] = useWatch({
    control,
    name: ["lat", "lng", "companyName", "address", "city", "state"],
  });

  const validPreviewCoords = React.useMemo(() => {
    return latLngFromGeoPoint({ type: "Point", coordinates: [Number(watchedLng), Number(watchedLat)] });
  }, [watchedLat, watchedLng]);

  const suggestedMachinery = React.useMemo(() => {
    const selectedSet = new Set(selectedIndustryIds);
    const mineSet = new Set(machinery.map((m) => m.toLowerCase()));
    const list: string[] = [];
    for (const ind of industries) {
      if (!selectedSet.has(ind._id)) continue;
      for (const machine of ind.relevantMachinery) {
        if (!mineSet.has(machine.toLowerCase()) && !list.includes(machine)) {
          list.push(machine);
        }
      }
    }
    return list.slice(0, 10);
  }, [industries, selectedIndustryIds, machinery]);

  const addMachinery = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    if (machinery.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setMachineryDraft("");
      return;
    }
    setMachinery((prev) => [...prev, clean]);
    setMachineryDraft("");
  };

  const removeMachinery = (name: string) => {
    setMachinery((prev) => prev.filter((item) => item !== name));
  };

  const toggleIndustry = (id: string) => {
    setSelectedIndustryIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((i) => i !== id);
      }
      return [...prev, id];
    });
  };

  const toggleSupplierType = (code: SupplierType) => {
    setPreferredTypes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleUseBrowserLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast({ tone: "warning", title: "Geolocation is not supported in this browser" });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setValue("lat", Number(position.coords.latitude.toFixed(5)), { shouldValidate: true });
        setValue("lng", Number(position.coords.longitude.toFixed(5)), { shouldValidate: true });
        setLocating(false);
        toast({ tone: "success", title: "Coordinates captured from browser" });
      },
      (err) => {
        setLocating(false);
        toast({
          tone: "warning",
          title: "Could not read current location",
          description: err.message,
        });
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const onSubmit = handleSubmit(async (values) => {
    if (selectedIndustryIds.length === 0) {
      toast({ tone: "warning", title: "Select at least one industry" });
      return;
    }
    if (machinery.length === 0) {
      toast({ tone: "warning", title: "Add at least one plant machine" });
      return;
    }

    const payload = {
      companyName: values.companyName.trim(),
      description: values.description?.trim() || "",
      contactName: values.contactName.trim(),
      contactPhone: values.contactPhone.trim(),
      industries: selectedIndustryIds,
      machinery,
      address: values.address.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      pinCode: values.pinCode.trim(),
      coordinates: [values.lng, values.lat] as [number, number],
      procurementPreferences: {
        preferredRadiusKm: values.preferredRadiusKm,
        preferredSupplierTypes: preferredTypes.filter((t) =>
          (SUPPLIER_TYPE_VALUES as readonly string[]).includes(t),
        ),
        alertLeadDays: values.alertLeadDays,
      },
    };

    try {
      if (isDemo) {
        updateDemoFactoryProfile(payload);
      } else {
        await factoryService.updateFactoryProfile(payload);
      }
      await refreshProfile();
      toast({
        tone: "success",
        title: "Factory profile saved",
        description: "Your company details, plant machinery and procurement preferences are updated.",
      });
    } catch (caught) {
      toast({
        tone: "error",
        title: "Could not save profile",
        description: getErrorMessage(caught),
      });
    }
  });

  return (
    <div className="space-y-6">
      <FactoryPageHeader
        title="Company Profile"
        description="Maintain your plant details, active industries, machinery list and verified coordinates used for distance sorting."
        actions={
          <Button
            type="submit"
            form="factory-profile-form"
            size="sm"
            loading={isSubmitting}
            loadingText="Saving…"
            leftIcon={<Save size={14} aria-hidden="true" />}
          >
            Save profile
          </Button>
        }
      />

      <form id="factory-profile-form" noValidate onSubmit={onSubmit} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left column: Organisation & Machinery */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-md border border-line bg-paper-raised p-5 shadow-card">
              <h2 className="font-display text-xl font-bold text-ink">Organisation details</h2>
              <p className="mt-1 text-xs text-ink-muted">
                Shown to suppliers when you submit a spare-part procurement request.
              </p>

              <div className="mt-4 space-y-4">
                <FormField name="companyName" label="Company name" required error={errors.companyName?.message}>
                  {({ invalid, ...field }) => (
                    <input {...field} {...register("companyName")} className={fieldControlClass({ invalid })} />
                  )}
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField name="contactName" label="Primary contact" required error={errors.contactName?.message}>
                    {({ invalid, ...field }) => (
                      <input {...field} {...register("contactName")} className={fieldControlClass({ invalid })} />
                    )}
                  </FormField>

                  <FormField name="contactPhone" label="Mobile number" required error={errors.contactPhone?.message}>
                    {({ invalid, ...field }) => (
                      <input
                        {...field}
                        {...register("contactPhone")}
                        className={fieldControlClass({ invalid, className: "font-mono" })}
                      />
                    )}
                  </FormField>
                </div>

                <div>
                  <span className="spec-label block text-ink-muted">Account email</span>
                  <p className="mt-1 rounded-md border border-line-soft bg-paper px-3 py-2 font-mono text-xs text-ink-secondary">
                    {user?.email ?? "—"}
                  </p>
                </div>

                <FormField name="description" label="Plant description" optional error={errors.description?.message}>
                  {({ invalid, ...field }) => (
                    <textarea
                      {...field}
                      {...register("description")}
                      rows={3}
                      className={fieldControlClass({ invalid, className: "h-auto py-2" })}
                    />
                  )}
                </FormField>
              </div>
            </section>

            <section className="rounded-md border border-line bg-paper-raised p-5 shadow-card">
              <h2 className="font-display text-xl font-bold text-ink">Industries &amp; machinery</h2>
              <p className="mt-1 text-xs text-ink-muted">
                Used to tailor quick-search chips and part compatibility across your workspace.
              </p>

              <div className="mt-4 space-y-5">
                <div>
                  <p className="spec-label mb-2">Linked industries ({selectedIndustryIds.length})</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {industries.map((ind) => {
                      const checked = selectedIndustryIds.includes(ind._id);
                      return (
                        <label
                          key={ind._id}
                          className={cn(
                            "flex cursor-pointer items-center gap-2.5 rounded-sm border px-3 py-2 text-xs transition-colors",
                            checked
                              ? "border-petrol-600 bg-petrol-50/70 font-semibold text-petrol-900"
                              : "border-line bg-paper text-ink-secondary hover:border-line-strong",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleIndustry(ind._id)}
                            className="size-4 rounded-xs border-line-strong"
                          />
                          <span className="truncate">{ind.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-line-soft pt-4">
                  <p className="spec-label mb-2">Plant machinery ({machinery.length})</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={machineryDraft}
                      onChange={(e) => setMachineryDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addMachinery(machineryDraft);
                        }
                      }}
                      placeholder="Add machine (e.g. Rice Huller, Boiler Pump)…"
                      className={fieldControlClass({ className: "flex-1" })}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      leftIcon={<Plus size={14} aria-hidden="true" />}
                      onClick={() => addMachinery(machineryDraft)}
                    >
                      Add
                    </Button>
                  </div>

                  {machinery.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {machinery.map((item) => (
                        <span
                          key={item}
                          className="inline-flex items-center gap-1.5 rounded-xs border border-line bg-paper px-2.5 py-1 font-mono text-2xs text-ink"
                        >
                          {item}
                          <button
                            type="button"
                            onClick={() => removeMachinery(item)}
                            aria-label={`Remove ${item}`}
                            className="text-ink-faint hover:text-danger"
                          >
                            <X size={12} aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : null}

                  {suggestedMachinery.length > 0 ? (
                    <div className="mt-3">
                      <p className="text-2xs text-ink-muted">Quick-add from selected industries:</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {suggestedMachinery.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => addMachinery(item)}
                            className="inline-flex items-center gap-1 rounded-xs border border-dashed border-line-strong bg-paper px-2 py-0.5 font-mono text-2xs text-ink-secondary hover:border-petrol-600 hover:text-petrol-800"
                          >
                            <Plus size={10} aria-hidden="true" />
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </section>
          </div>

          {/* Right column: Plant Location & Procurement Preferences */}
          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-md border border-line bg-paper-raised p-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-ink">Plant location</h2>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  loading={locating}
                  leftIcon={<Crosshair size={13} aria-hidden="true" />}
                  onClick={handleUseBrowserLocation}
                >
                  Use GPS
                </Button>
              </div>

              <div className="mt-4 space-y-4">
                <FormField name="address" label="Street / MIDC plot address" required error={errors.address?.message}>
                  {({ invalid, ...field }) => (
                    <input {...field} {...register("address")} className={fieldControlClass({ invalid })} />
                  )}
                </FormField>

                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField name="city" label="City" required error={errors.city?.message}>
                    {({ invalid, ...field }) => (
                      <input {...field} {...register("city")} className={fieldControlClass({ invalid })} />
                    )}
                  </FormField>
                  <FormField name="state" label="State" required error={errors.state?.message}>
                    {({ invalid, ...field }) => (
                      <input {...field} {...register("state")} className={fieldControlClass({ invalid })} />
                    )}
                  </FormField>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <FormField name="pinCode" label="PIN code" required error={errors.pinCode?.message}>
                    {({ invalid, ...field }) => (
                      <input
                        {...field}
                        {...register("pinCode")}
                        className={fieldControlClass({ invalid, className: "font-mono" })}
                      />
                    )}
                  </FormField>
                  <FormField name="lat" label="Latitude" required error={errors.lat?.message}>
                    {({ invalid, ...field }) => (
                      <input
                        {...field}
                        {...register("lat", { valueAsNumber: true })}
                        type="number"
                        step="any"
                        className={fieldControlClass({ invalid, className: "font-mono" })}
                      />
                    )}
                  </FormField>
                  <FormField name="lng" label="Longitude" required error={errors.lng?.message}>
                    {({ invalid, ...field }) => (
                      <input
                        {...field}
                        {...register("lng", { valueAsNumber: true })}
                        type="number"
                        step="any"
                        className={fieldControlClass({ invalid, className: "font-mono" })}
                      />
                    )}
                  </FormField>
                </div>

                {validPreviewCoords ? (
                  <SupplierLocationMap
                    lat={validPreviewCoords.lat}
                    lng={validPreviewCoords.lng}
                    name={watchedCompany || "Factory plant"}
                    addressLine={[watchedAddress, watchedCity, watchedState].filter(Boolean).join(", ")}
                    className="h-44 w-full overflow-hidden rounded-md border border-line bg-paper-sunk [&_.leaflet-container]:font-sans [&_.leaflet-popup-content]:text-xs"
                  />
                ) : (
                  <SupplierMapUnavailable className="blueprint-grid flex h-36 flex-col items-center justify-center gap-1 rounded-md border border-dashed border-line-strong bg-paper px-4 text-center" />
                )}
              </div>
            </section>

            <section className="rounded-md border border-line bg-paper-raised p-5 shadow-card">
              <h2 className="font-display text-xl font-bold text-ink">Procurement preferences</h2>
              <div className="mt-4 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    name="preferredRadiusKm"
                    label="Preferred radius (km)"
                    error={errors.preferredRadiusKm?.message}
                  >
                    {({ invalid, ...field }) => (
                      <input
                        {...field}
                        {...register("preferredRadiusKm", { valueAsNumber: true })}
                        type="number"
                        min={10}
                        max={2000}
                        className={fieldControlClass({ invalid, className: "font-mono" })}
                      />
                    )}
                  </FormField>
                  <FormField
                    name="alertLeadDays"
                    label="Reorder alert lead (days)"
                    error={errors.alertLeadDays?.message}
                  >
                    {({ invalid, ...field }) => (
                      <input
                        {...field}
                        {...register("alertLeadDays", { valueAsNumber: true })}
                        type="number"
                        min={1}
                        max={90}
                        className={fieldControlClass({ invalid, className: "font-mono" })}
                      />
                    )}
                  </FormField>
                </div>

                <div>
                  <p className="spec-label mb-2">Preferred supplier types</p>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {SUPPLIER_TYPES.map((type) => {
                      const checked = preferredTypes.includes(type.code);
                      return (
                        <label
                          key={type.code}
                          className="flex cursor-pointer items-center gap-2 rounded-sm border border-line-soft bg-paper px-2.5 py-1.5 text-xs text-ink-secondary"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSupplierType(type.code)}
                            className="size-3.5 rounded-xs border-line-strong"
                          />
                          <span className="truncate">{type.shortLabel}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </form>
    </div>
  );
}
