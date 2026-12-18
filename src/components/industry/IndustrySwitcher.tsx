"use client";

import * as React from "react";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { ArrowUpRight, Check, ChevronDown, Layers, type LucideIcon } from "lucide-react";

import { industryShortName } from "@/constants/industries";
import { FACTORY_ROUTES, SUPPLIER_ROUTES } from "@/constants/routes";
import { resolveIcon } from "@/lib/iconMap";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useIndustry } from "@/providers/IndustryProvider";
import type { Industry } from "@/types";

/** Radio value standing in for `null` ("All My Industries") inside the dropdown. */
const ALL_RADIO_VALUE = "__all__";

const ITEM_CLASS =
  "flex cursor-pointer select-none items-center gap-2.5 rounded-sm px-2 py-2 outline-none transition-colors data-[highlighted]:bg-paper-sunk data-[state=checked]:bg-petrol-50";

/**
 * Renders a resolved Lucide icon. Kept as a plain render helper (rather than a
 * component created in render) so the resolved component type is stable.
 */
function renderIcon(icon: LucideIcon, size: number) {
  return React.createElement(icon, { size, "aria-hidden": true });
}

function IndustryTile({ industry }: { industry: Industry }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-blueprint text-blueprint-ink"
    >
      {renderIcon(resolveIcon(industry.icon, Layers), 14)}
    </span>
  );
}

/**
 * Active-industry switcher for the dashboard topbar (section 3.1). Lists the
 * signed-in user's linked industries plus "All My Industries" (null), persists
 * the choice through IndustryProvider and links to the industry management page.
 */
export function IndustrySwitcher({ className }: { className?: string }) {
  const { role } = useAuth();
  const { scopedIndustries, activeIndustry, activeIndustryId, allIndustriesLabel, setActiveIndustryId } = useIndustry();

  const hasIndustries = scopedIndustries.length > 0;
  const activeLabel = activeIndustry
    ? industryShortName(activeIndustry)
    : hasIndustries
      ? allIndustriesLabel
      : "No industries linked";
  const activeIcon = activeIndustry ? resolveIcon(activeIndustry.icon, Layers) : Layers;
  const manageHref = role === "supplier" ? SUPPLIER_ROUTES.industries : FACTORY_ROUTES.industries;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`Active industry: ${activeIndustry ? activeIndustry.name : activeLabel}. Switch active industry`}
          className={cn(
            "inline-flex h-9 max-w-[8.5rem] shrink-0 items-center gap-2 rounded-md border border-line bg-paper-raised pl-1.5 pr-1.5 text-left shadow-card transition-colors hover:border-line-strong hover:bg-paper-elevated data-[state=open]:border-petrol-600 sm:max-w-[14.5rem] sm:pl-2 sm:pr-2",
            className,
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-xs",
              activeIndustry ? "bg-blueprint text-blueprint-ink" : "border border-line bg-paper text-ink-muted",
            )}
          >
            {renderIcon(activeIcon, 13)}
          </span>
          <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink sm:text-sm">{activeLabel}</span>
          <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-ink-faint" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={8}
          className="z-50 w-76 max-w-[calc(100vw-1.5rem)] rounded-lg border border-line-strong bg-paper-elevated p-1.5 shadow-dialog outline-none data-[state=open]:animate-scale-in"
        >
          <DropdownMenu.Label className="px-2 pb-2 pt-1">
            <span className="spec-label block text-petrol-700">Active industry</span>
            <span className="mt-0.5 block text-xs leading-snug text-ink-muted">
              Scopes dashboard content, categories and search defaults.
            </span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="mb-1 h-px bg-line-soft" />

          <DropdownMenu.RadioGroup value={activeIndustryId ?? ALL_RADIO_VALUE}>
            <DropdownMenu.RadioItem
              value={ALL_RADIO_VALUE}
              onSelect={() => setActiveIndustryId(null)}
              className={ITEM_CLASS}
            >
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-sm border border-line bg-paper text-ink-muted"
              >
                <Layers size={14} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">{allIndustriesLabel}</span>
                <span className="block truncate text-xs text-ink-faint">Content from every linked industry</span>
              </span>
              <DropdownMenu.ItemIndicator className="ml-auto shrink-0 text-petrol-700">
                <Check size={15} aria-hidden="true" />
              </DropdownMenu.ItemIndicator>
            </DropdownMenu.RadioItem>

            {scopedIndustries.map((industry) => (
              <DropdownMenu.RadioItem
                key={industry._id}
                value={industry._id}
                onSelect={() => setActiveIndustryId(industry._id)}
                className={ITEM_CLASS}
              >
                <IndustryTile industry={industry} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{industry.name}</span>
                  <span className="block truncate text-xs text-ink-faint">
                    {industry.subcategories.length} subcategories · {industry.componentCategories.length} component
                    categories
                  </span>
                </span>
                <DropdownMenu.ItemIndicator className="ml-auto shrink-0 text-petrol-700">
                  <Check size={15} aria-hidden="true" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>

          <DropdownMenu.Separator className="my-1.5 h-px bg-line-soft" />
          <DropdownMenu.Item
            asChild
            className="flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-2 text-xs font-semibold text-petrol-700 outline-none transition-colors data-[highlighted]:bg-petrol-50 data-[highlighted]:text-petrol-900"
          >
            <Link href={manageHref}>
              <ArrowUpRight size={14} aria-hidden="true" />
              {role === "supplier" ? "Manage industries served" : "Manage your industries"}
            </Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
