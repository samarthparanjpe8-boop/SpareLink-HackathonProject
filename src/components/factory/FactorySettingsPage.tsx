"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Bell, Lock, LogOut, Save, ShieldCheck, Sliders } from "lucide-react";
import { z } from "zod";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { FormField } from "@/components/common/FormField";
import { useToast } from "@/components/common/Toast";
import { fieldControlClass } from "@/components/common/fieldStyles";
import { FilterField, FilterSelect, type SelectOption } from "@/components/public/FilterControls";
import { apiRequest } from "@/lib/api";
import { updateDemoFactoryProfile } from "@/lib/demoFactoryData";
import { getErrorMessage } from "@/lib/errors";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";
import { factoryService } from "@/services";

import { FactoryPageHeader } from "./FactoryPageHeader";

const ALERT_PREFS_STORAGE_KEY = "sparelink_factory_alert_prefs";

interface AlertPreferences {
  quoteNotifications: boolean;
  statusUpdates: boolean;
  aiReorderAlerts: boolean;
  weeklyDigest: boolean;
}

const DEFAULT_ALERT_PREFS: AlertPreferences = {
  quoteNotifications: true,
  statusUpdates: true,
  aiReorderAlerts: true,
  weeklyDigest: false,
};

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Re-enter your new password."),
  })
  .refine((vals) => vals.newPassword === vals.confirmPassword, {
    path: ["confirmPassword"],
    message: "New passwords do not match.",
  });

type PasswordValues = z.infer<typeof passwordSchema>;

/**
 * Factory Settings page (section 7.6): workspace defaults (active industry,
 * preferred radius, alert lead window), local notification preferences and
 * account/security controls.
 */
export function FactorySettingsPage() {
  const { user, factoryProfile, isDemo, refreshProfile, logout } = useAuth();
  const { scopedIndustries, activeIndustryId, allIndustriesLabel, setActiveIndustryId } = useIndustry();
  const { toast } = useToast();

  const [radiusKm, setRadiusKm] = React.useState<number>(
    () => factoryProfile?.procurementPreferences?.preferredRadiusKm ?? 150,
  );
  const [alertLeadDays, setAlertLeadDays] = React.useState<number>(
    () => factoryProfile?.procurementPreferences?.alertLeadDays ?? 14,
  );
  const [savingDefaults, setSavingDefaults] = React.useState(false);

  const [alertPrefs, setAlertPrefs] = React.useState<AlertPreferences>(DEFAULT_ALERT_PREFS);

  React.useEffect(() => {
    queueMicrotask(() => {
      setRadiusKm(factoryProfile?.procurementPreferences?.preferredRadiusKm ?? 150);
      setAlertLeadDays(factoryProfile?.procurementPreferences?.alertLeadDays ?? 14);
    });
  }, [factoryProfile]);

  React.useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem(ALERT_PREFS_STORAGE_KEY);
        if (raw) {
          setAlertPrefs({ ...DEFAULT_ALERT_PREFS, ...(JSON.parse(raw) as Partial<AlertPreferences>) });
        }
      } catch {
        // Ignore invalid localStorage payload
      }
    });
  }, []);

  const updateAlertPref = (key: keyof AlertPreferences, value: boolean) => {
    setAlertPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        window.localStorage.setItem(ALERT_PREFS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    toast({ tone: "success", title: "Alert preference updated" });
  };

  const handleSaveDefaults = async () => {
    setSavingDefaults(true);
    try {
      const payload = {
        procurementPreferences: {
          preferredRadiusKm: Math.max(10, Math.min(2000, radiusKm || 150)),
          alertLeadDays: Math.max(1, Math.min(90, alertLeadDays || 14)),
        },
      };
      if (isDemo) {
        updateDemoFactoryProfile(payload);
      } else {
        await factoryService.updateFactoryProfile(payload);
      }
      await refreshProfile();
      toast({
        tone: "success",
        title: "Workspace defaults saved",
        description: `Preferred radius ${payload.procurementPreferences.preferredRadiusKm} km · Reorder lead ${payload.procurementPreferences.alertLeadDays} days.`,
      });
    } catch (caught) {
      toast({
        tone: "error",
        title: "Could not save defaults",
        description: getErrorMessage(caught),
      });
    } finally {
      setSavingDefaults(false);
    }
  };

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting: changingPassword },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onChangePassword = handleSubmit(async (values) => {
    if (isDemo) {
      toast({
        tone: "info",
        title: "Demo account",
        description: "Password changes are disabled for local demo sessions.",
      });
      return;
    }
    try {
      await apiRequest<unknown>("/auth/change-password", {
        method: "POST",
        body: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
      });
      reset();
      toast({ tone: "success", title: "Password updated" });
    } catch (caught) {
      toast({
        tone: "error",
        title: "Could not change password",
        description: getErrorMessage(caught),
      });
    }
  });

  const industryScopeOptions = React.useMemo<SelectOption[]>(() => {
    return [
      { value: "__all__", label: allIndustriesLabel },
      ...scopedIndustries.map((ind) => ({ value: ind._id, label: ind.name })),
    ];
  }, [allIndustriesLabel, scopedIndustries]);

  return (
    <div className="space-y-6">
      <FactoryPageHeader
        title="Settings"
        description="Configure your default industry scope, procurement thresholds, notification preferences and account security."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Procurement & Industry Defaults */}
          <section className="rounded-md border border-line bg-paper-raised p-5 shadow-card">
            <div className="flex items-center gap-2 border-b border-line-soft pb-3">
              <Sliders size={16} aria-hidden="true" className="text-petrol-700" />
              <h2 className="font-display text-xl font-bold text-ink">Procurement &amp; workspace defaults</h2>
            </div>

            <div className="mt-4 space-y-4">
              <FilterField
                label="Default active industry scope"
                htmlFor="settings-industry-scope"
                hint="Syncs directly with the topbar IndustrySwitcher and persists on this device."
              >
                <FilterSelect
                  id="settings-industry-scope"
                  value={activeIndustryId ?? "__all__"}
                  onChange={(val) => setActiveIndustryId(val === "__all__" ? null : val)}
                  options={industryScopeOptions}
                />
              </FilterField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FilterField
                  label="Preferred search radius (km)"
                  htmlFor="settings-radius"
                  hint="Default supplier distance filter"
                >
                  <input
                    id="settings-radius"
                    type="number"
                    min={10}
                    max={2000}
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    className={fieldControlClass({ className: "font-mono" })}
                  />
                </FilterField>

                <FilterField
                  label="Reorder alert lead window (days)"
                  htmlFor="settings-lead-days"
                  hint="Advance notice for AI reorder estimates"
                >
                  <input
                    id="settings-lead-days"
                    type="number"
                    min={1}
                    max={90}
                    value={alertLeadDays}
                    onChange={(e) => setAlertLeadDays(Number(e.target.value))}
                    className={fieldControlClass({ className: "font-mono" })}
                  />
                </FilterField>
              </div>

              <div className="flex justify-end border-t border-line-soft pt-3">
                <Button
                  size="sm"
                  loading={savingDefaults}
                  loadingText="Saving…"
                  leftIcon={<Save size={14} aria-hidden="true" />}
                  onClick={() => void handleSaveDefaults()}
                >
                  Save defaults
                </Button>
              </div>
            </div>
          </section>

          {/* Notification preferences */}
          <section className="rounded-md border border-line bg-paper-raised p-5 shadow-card">
            <div className="flex items-center gap-2 border-b border-line-soft pb-3">
              <Bell size={16} aria-hidden="true" className="text-petrol-700" />
              <h2 className="font-display text-xl font-bold text-ink">Alert &amp; notification preferences</h2>
            </div>

            <ul className="mt-4 divide-y divide-line-soft">
              {[
                {
                  key: "quoteNotifications" as const,
                  title: "Supplier quotations",
                  description: "Highlight when a supplier responds with a quoted unit price.",
                },
                {
                  key: "statusUpdates" as const,
                  title: "Order status milestones",
                  description: "Track transitions from Accepted to Processing and Completed.",
                },
                {
                  key: "aiReorderAlerts" as const,
                  title: "AI reorder window alerts",
                  description: "Surface upcoming estimated reorder windows inside Overview and notifications.",
                },
                {
                  key: "weeklyDigest" as const,
                  title: "Weekly procurement summary",
                  description: "Local workspace preference for periodic spend & open-request summaries.",
                },
              ].map((item) => (
                <li key={item.key} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold text-ink">{item.title}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{item.description}</p>
                  </div>
                  <input
                    type="checkbox"
                    aria-label={item.title}
                    checked={alertPrefs[item.key]}
                    onChange={(e) => updateAlertPref(item.key, e.target.checked)}
                    className="mt-1 size-4 shrink-0 cursor-pointer rounded-xs border-line-strong"
                  />
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right column: Account & Security */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-md border border-line bg-paper-raised p-5 shadow-card">
            <div className="flex items-center justify-between gap-2 border-b border-line-soft pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} aria-hidden="true" className="text-petrol-700" />
                <h2 className="font-display text-xl font-bold text-ink">Account session</h2>
              </div>
              <Badge tone={isDemo ? "info" : "verified"} size="sm">
                {isDemo ? "Local demo" : "Live session"}
              </Badge>
            </div>

            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="spec-label">Signed in as</dt>
                <dd className="font-medium text-ink">{user?.name ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="spec-label">Email</dt>
                <dd className="font-mono text-ink-secondary">{user?.email ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="spec-label">Organisation</dt>
                <dd className="text-right font-medium text-ink">{factoryProfile?.companyName ?? "—"}</dd>
              </div>
            </dl>

            <div className="mt-4 border-t border-line-soft pt-3">
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                leftIcon={<LogOut size={14} aria-hidden="true" />}
                onClick={() => logout()}
              >
                Sign out of SpareLink
              </Button>
            </div>
          </section>

          <section className="rounded-md border border-line bg-paper-raised p-5 shadow-card">
            <div className="flex items-center gap-2 border-b border-line-soft pb-3">
              <Lock size={16} aria-hidden="true" className="text-petrol-700" />
              <h2 className="font-display text-xl font-bold text-ink">Security</h2>
            </div>

            {isDemo ? (
              <p className="mt-3 rounded-sm border border-dashed border-line-strong bg-paper px-3.5 py-3 text-xs text-ink-muted">
                You are signed in with a local demo session. Password management is available for live registered accounts.
              </p>
            ) : (
              <form noValidate onSubmit={onChangePassword} className="mt-4 space-y-3.5">
                <FormField
                  name="currentPassword"
                  label="Current password"
                  required
                  error={errors.currentPassword?.message}
                >
                  {({ invalid, ...field }) => (
                    <input
                      {...field}
                      {...register("currentPassword")}
                      type="password"
                      autoComplete="current-password"
                      className={fieldControlClass({ invalid })}
                    />
                  )}
                </FormField>

                <FormField
                  name="newPassword"
                  label="New password"
                  required
                  error={errors.newPassword?.message}
                >
                  {({ invalid, ...field }) => (
                    <input
                      {...field}
                      {...register("newPassword")}
                      type="password"
                      autoComplete="new-password"
                      className={fieldControlClass({ invalid })}
                    />
                  )}
                </FormField>

                <FormField
                  name="confirmPassword"
                  label="Confirm new password"
                  required
                  error={errors.confirmPassword?.message}
                >
                  {({ invalid, ...field }) => (
                    <input
                      {...field}
                      {...register("confirmPassword")}
                      type="password"
                      autoComplete="new-password"
                      className={fieldControlClass({ invalid })}
                    />
                  )}
                </FormField>

                <Button type="submit" variant="secondary" size="sm" loading={changingPassword} fullWidth>
                  Update password
                </Button>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
