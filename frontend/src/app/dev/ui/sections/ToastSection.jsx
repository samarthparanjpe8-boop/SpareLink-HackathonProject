"use client";
import * as React from "react";
import { Button, useToast } from "@/components/common";
import { Panel, Section } from "../bench-ui";
const TOAST_GUIDE = [
    { tone: "info", label: "Notice", duration: "5 s", use: "Neutral confirmations and background completions." },
    { tone: "success", label: "Confirmed", duration: "5 s", use: "Saved, sent or accepted actions." },
    { tone: "warning", label: "Attention", duration: "7 s", use: "429 rate limits and recoverable configuration issues." },
    { tone: "error", label: "Failed", duration: "8 s", use: "Rejected mutations and validation failures." },
    { tone: "urgent", label: "Urgent", duration: "9 s", use: "Stoppage alerts, low stock, critical supplier messages." },
];
export function ToastSection() {
    const { toast } = useToast();
    const [lastAction, setLastAction] = React.useState(null);
    const fire = (tone) => {
        switch (tone) {
            case "info":
                toast({
                    tone: "info",
                    title: "Quotation requested",
                    description: "Vidarbha Bearing & Power Transmission has 48 hours to respond. REQ-2026-000142.",
                });
                break;
            case "success":
                toast({
                    tone: "success",
                    title: "Request accepted",
                    description: "TXN-2026-000089 was created for ₹12,400. The supplier has been notified.",
                });
                break;
            case "warning":
                toast({
                    tone: "warning",
                    title: "Too many AI requests",
                    description: "Rate limit reached (429). Try again in about 30 seconds.",
                });
                break;
            case "error":
                toast({
                    tone: "error",
                    title: "Could not save the listing",
                    description: "This part number is already used by another active listing.",
                });
                break;
            case "urgent":
                toast({
                    tone: "urgent",
                    title: "Stoppage alert · Line 2",
                    description: "Bearing 6205-2RS stock is at 2 units — below the 5-unit threshold.",
                });
                break;
        }
    };
    return (<Section id="toast" index="06" title="Toast" summary="Radix Toast · queued · pauses on hover · swipe to dismiss">
      <Panel title="Queue a message" note="Provider is mounted once in src/app/layout.tsx">
        <div className="flex flex-wrap gap-2">
          {TOAST_GUIDE.map((item) => (<Button key={item.tone} variant="secondary" onClick={() => fire(item.tone)}>
              {item.label}
            </Button>))}
          <Button onClick={() => toast({
            tone: "info",
            title: "New quotation received",
            description: "Bearing 6205-2RS · ₹1,240 per unit from Vidarbha Bearing & Power Transmission.",
            action: {
                label: "View request",
                altText: "View request REQ-2026-000142",
                onClick: () => setLastAction("View request REQ-2026-000142 selected (demo)."),
            },
        })}>
            With action
          </Button>
        </div>

        {lastAction ? (<p role="status" className="part-number mt-4 text-2xs text-ink-muted">
            Last action: <span className="text-ink">{lastAction}</span>
          </p>) : null}

        <div className="mt-5 overflow-hidden rounded-sm border border-line">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-ink bg-paper-sunk/60">
                  <th scope="col" className="px-3 py-2 font-mono text-2xs font-medium uppercase tracking-[0.08em] text-ink-muted">
                    Tone
                  </th>
                  <th scope="col" className="px-3 py-2 font-mono text-2xs font-medium uppercase tracking-[0.08em] text-ink-muted">
                    Label
                  </th>
                  <th scope="col" className="px-3 py-2 font-mono text-2xs font-medium uppercase tracking-[0.08em] text-ink-muted">
                    Auto-dismiss
                  </th>
                  <th scope="col" className="hidden px-3 py-2 font-mono text-2xs font-medium uppercase tracking-[0.08em] text-ink-muted sm:table-cell">
                    Use for
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft bg-paper-raised">
                {TOAST_GUIDE.map((item) => (<tr key={item.tone}>
                    <td className="part-number whitespace-nowrap px-3 py-2 text-ink">{item.tone}</td>
                    <td className="whitespace-nowrap px-3 py-2 font-medium text-ink">{item.label}</td>
                    <td className="part-number whitespace-nowrap px-3 py-2 text-ink-secondary">{item.duration}</td>
                    <td className="hidden px-3 py-2 text-ink-muted sm:table-cell">{item.use}</td>
                  </tr>))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-muted">
          Up to four toasts stack bottom-right; the newest sits at the bottom of the stack. Error and urgent
          tones stay longer. Pass an <span className="part-number text-ink-secondary">id</span> to replace a
          toast in place (for example, progress → done).
        </p>
      </Panel>
    </Section>);
}
