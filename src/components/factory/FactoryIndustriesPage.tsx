"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, Layers, RefreshCw, Save } from "lucide-react";

import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonLoader";
import { useToast } from "@/components/common/Toast";
import { FACTORY_ROUTES } from "@/constants/routes";
import { updateDemoFactoryProfile } from "@/lib/demoFactoryData";
import { getErrorMessage } from "@/lib/errors";
import { resolveIcon } from "@/lib/iconMap";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";
import { factoryService } from "@/services";
import type { Industry } from "@/types";

import { FactoryPageHeader } from "./FactoryPageHeader";

/**
 * Factory Industries page (section 7.1 / 7.6): inspects the factory's linked
 * industry verticals, switches the active workspace scope, and lets the factory
 * add or remove industries on its profile.
 */
export function FactoryIndustriesPage() {
  const { factoryProfile, isDemo, refreshProfile } = useAuth();
  const {
    industries,
    isCatalogLoading,
    catalogError,
    refreshIndustries,
    scopedIndustries,
    activeIndustryId,
    setActiveIndustryId,
  } = useIndustry();
  const { toast } = useToast();

  const initialIds = React.useMemo(
    () => (factoryProfile?.industries ?? []).map((ind) => ind._id),
    [factoryProfile?.industries],
  );

  const [selectedIds, setSelectedIds] = React.useState<string[]>(initialIds);
  const [focusedSlug, setFocusedSlug] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    queueMicrotask(() => setSelectedIds(initialIds));
  }, [initialIds]);

  const dirty = React.useMemo(() => {
    if (selectedIds.length !== initialIds.length) return true;
    const initSet = new Set(initialIds);
    return selectedIds.some((id) => !initSet.has(id));
  }, [selectedIds, initialIds]);

  const toggleIndustry = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) {
          toast({
            tone: "warning",
            title: "At least one industry required",
            description: "Your factory profile must stay linked to at least one industry vertical.",
          });
          return prev;
        }
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  };

  const handleSave = async () => {
    if (selectedIds.length === 0) return;
    setSaving(true);
    try {
      if (isDemo) {
        updateDemoFactoryProfile({ industries: selectedIds });
      } else {
        await factoryService.updateFactoryProfile({ industries: selectedIds });
      }
      await refreshProfile();
      toast({
        tone: "success",
        title: "Industries updated",
        description: `${selectedIds.length} vertical${selectedIds.length === 1 ? "" : "s"} linked to your plant.`,
      });
    } catch (caught) {
      toast({
        tone: "error",
        title: "Could not update industries",
        description: getErrorMessage(caught),
      });
    } finally {
      setSaving(false);
    }
  };

  const inspectedIndustry: Industry | null = React.useMemo(() => {
    if (focusedSlug) {
      return industries.find((i) => i.slug === focusedSlug) ?? null;
    }
    return scopedIndustries[0] ?? industries[0] ?? null;
  }, [focusedSlug, industries, scopedIndustries]);

  return (
    <div className="space-y-6">
      <FactoryPageHeader
        title="Industries"
        description="Manage the industrial verticals your plant operates in. Your active industry in the topbar scopes Overview widgets, component categories and search defaults."
        actions={
          <Button
            variant="primary"
            size="sm"
            disabled={!dirty}
            loading={saving}
            loadingText="Saving…"
            leftIcon={<Save size={14} aria-hidden="true" />}
            onClick={() => void handleSave()}
          >
            Save linked industries
          </Button>
        }
      />

      {/* Active & Linked Industries strip */}
      <section aria-label="Your linked industries" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-ink">
            Linked to your plant ({scopedIndustries.length})
          </h2>
          {activeIndustryId !== null ? (
            <Button variant="ghost" size="sm" onClick={() => setActiveIndustryId(null)}>
              Reset scope to All My Industries
            </Button>
          ) : null}
        </div>

        {scopedIndustries.length === 0 ? (
          <EmptyState
            size="sm"
            icon={Layers}
            title="No industries linked yet"
            description="Select one or more verticals below and save your profile."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {scopedIndustries.map((ind) => {
              const Icon = resolveIcon(ind.icon, Layers);
              const isActiveScope = activeIndustryId === ind._id;
              return (
                <article
                  key={ind._id}
                  className={cn(
                    "flex flex-col rounded-md border bg-paper-raised p-4 shadow-card",
                    isActiveScope ? "border-petrol-600 ring-1 ring-petrol-600/20" : "border-line",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-blueprint text-blueprint-ink"
                      >
                        <Icon size={17} />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-bold leading-tight text-ink">{ind.name}</h3>
                        <p className="spec-label mt-1">
                          {ind.relevantMachinery.length} machinery · {ind.componentCategories.length} categories
                        </p>
                      </div>
                    </div>
                    {isActiveScope ? (
                      <Badge tone="primary" size="sm" marker>
                        Active
                      </Badge>
                    ) : null}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line-soft pt-3">
                    <Button
                      variant={isActiveScope ? "secondary" : "primary"}
                      size="sm"
                      onClick={() => setActiveIndustryId(isActiveScope ? null : ind._id)}
                    >
                      {isActiveScope ? "Show all" : "Set active scope"}
                    </Button>
                    <Button asChild variant="secondary" size="sm">
                      <Link href={`${FACTORY_ROUTES.parts}?industryId=${encodeURIComponent(ind._id)}`}>
                        Find parts
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* All Platform Verticals selector + taxonomy inspector */}
      {isCatalogLoading ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-80 lg:col-span-7" />
          <Skeleton className="h-80 lg:col-span-5" />
        </div>
      ) : catalogError ? (
        <EmptyState
          tone="error"
          title="Could not load industry catalogue"
          description={catalogError}
          action={
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw size={14} aria-hidden="true" />}
              onClick={refreshIndustries}
            >
              Retry
            </Button>
          }
        />
      ) : (
        <section aria-label="All SpareLink industry verticals" className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-ink">
                All platform verticals ({industries.length})
              </h2>
              <span className="spec-label">{selectedIds.length} selected</span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {industries.map((ind) => {
                const Icon = resolveIcon(ind.icon, Layers);
                const checked = selectedIds.includes(ind._id);
                const inspecting = inspectedIndustry?._id === ind._id;

                return (
                  <div
                    key={ind._id}
                    className={cn(
                      "flex items-start gap-3 rounded-md border p-3.5 transition-colors",
                      checked
                        ? "border-petrol-600 bg-paper-elevated shadow-card"
                        : "border-line bg-paper-raised",
                      inspecting && "ring-1 ring-petrol-600/35",
                    )}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={`Link ${ind.name}`}
                      onClick={() => toggleIndustry(ind._id)}
                      className={cn(
                        "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-xs border transition-colors",
                        checked
                          ? "border-petrol-700 bg-petrol-600 text-paper-raised"
                          : "border-line-strong bg-paper hover:border-petrol-600",
                      )}
                    >
                      {checked ? <Check size={13} strokeWidth={2.5} aria-hidden="true" /> : null}
                    </button>

                    <button
                      type="button"
                      onClick={() => setFocusedSlug(ind.slug)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <Icon size={15} aria-hidden="true" className="shrink-0 text-petrol-700" />
                        <span className="truncate text-sm font-semibold text-ink">{ind.name}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-ink-muted">{ind.description}</p>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Taxonomy Inspector */}
          <div className="lg:col-span-5">
            {inspectedIndustry ? (
              <div className="sticky top-[4.75rem] rounded-md border border-line-strong bg-paper-elevated p-5 shadow-raised">
                <p className="spec-label text-petrol-700">Industry taxonomy</p>
                <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-ink">
                  {inspectedIndustry.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {inspectedIndustry.description}
                </p>

                <div className="mt-4 space-y-4 border-t border-line-soft pt-4">
                  <div>
                    <p className="spec-label">Subcategories ({inspectedIndustry.subcategories.length})</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {inspectedIndustry.subcategories.map((sub) => (
                        <span
                          key={sub}
                          className="rounded-xs border border-line-soft bg-paper px-2 py-0.5 text-xs text-ink-secondary"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="spec-label">
                      Relevant machinery ({inspectedIndustry.relevantMachinery.length})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {inspectedIndustry.relevantMachinery.map((m) => (
                        <span
                          key={m}
                          className="rounded-xs border border-line bg-paper-raised px-2 py-0.5 font-mono text-2xs text-ink-secondary"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="spec-label">
                      Component categories ({inspectedIndustry.componentCategories.length})
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {inspectedIndustry.componentCategories.map((cat) => (
                        <Link
                          key={cat}
                          href={`${FACTORY_ROUTES.parts}?industryId=${encodeURIComponent(inspectedIndustry._id)}&componentCategory=${encodeURIComponent(cat)}`}
                          className="rounded-xs border border-petrol-200 bg-petrol-50 px-2 py-0.5 text-xs font-medium text-petrol-800 hover:border-petrol-600"
                        >
                          {cat}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      )}
    </div>
  );
}
