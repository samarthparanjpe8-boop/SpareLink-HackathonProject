import { cn } from "@/lib/utils";

/**
 * Shared control styling for native inputs, selects and textareas used inside
 * FormField. Kept separate from the component so server and client modules
 * can both read it.
 */
export const FIELD_CONTROL_BASE =
  "block w-full rounded-sm border border-line-strong bg-paper-elevated px-3 py-2 text-sm leading-snug text-ink shadow-[inset_0_1px_1px_rgb(20_26_28/0.04)] transition-colors duration-150 placeholder:text-ink-faint hover:border-ink-faint focus:border-petrol-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petrol-600 disabled:cursor-not-allowed disabled:border-line disabled:bg-paper-sunk disabled:text-ink-muted disabled:placeholder:text-ink-faint aria-[invalid=true]:border-danger aria-[invalid=true]:hover:border-danger aria-[invalid=true]:focus:border-danger aria-[invalid=true]:focus-visible:outline-danger";

export function fieldControlClass(options: { invalid?: boolean; className?: string } = {}): string {
  return cn(FIELD_CONTROL_BASE, options.invalid && "border-danger hover:border-danger", options.className);
}
