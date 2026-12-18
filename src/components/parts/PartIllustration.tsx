import { useId } from "react";

import { renderPartIllustration } from "@/lib/partIllustrations";
import { cn } from "@/lib/utils";

export interface PartIllustrationProps {
  /** Part `componentCategory`, e.g. "Bearings", "Hydraulic valves". */
  category: string;
  /** Accessible description; defaults to "<category> technical drawing". */
  label?: string;
  className?: string;
}

/**
 * Inline blueprint illustration for a spare part, keyed by its component
 * category. Pure SVG — no external image requests, scales to any container.
 */
export function PartIllustration({ category, label, className }: PartIllustrationProps) {
  const reactId = useId();
  const uid = `p${reactId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const svg = renderPartIllustration(category, { uid });

  return (
    <div
      role="img"
      aria-label={label ?? `${category || "Spare part"} technical drawing`}
      className={cn(
        "overflow-hidden rounded-md border border-line bg-blueprint [&_svg]:block [&_svg]:h-auto [&_svg]:w-full",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
