"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Maximize2, MessageSquareText, X } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { ChatWindow } from "./ChatWindow";
export function FloatingChatWidget() {
    const pathname = usePathname();
    const { role } = useAuth();
    const [open, setOpen] = React.useState(false);
    if (pathname?.endsWith("/assistant"))
        return null;
    if (role !== "factory" && role !== "supplier")
        return null;
    const fullPageHref = role === "supplier" ? "/supplier/assistant" : "/factory/assistant";
    return (<div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {open ? (<div className="w-[min(30rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-line-strong bg-paper-raised shadow-dialog">
          <div className="flex items-center justify-between border-b border-line bg-blueprint px-3.5 py-2 text-blueprint-ink">
            <span className="font-mono text-2xs font-semibold uppercase tracking-[0.08em]">
              AI Assistant
            </span>
            <div className="flex items-center gap-1">
              <Link href={fullPageHref} onClick={() => setOpen(false)} aria-label="Open full-screen assistant" className="inline-flex size-7 items-center justify-center rounded-sm hover:bg-petrol-700">
                <Maximize2 size={14} aria-hidden="true"/>
              </Link>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close AI Assistant" className="inline-flex size-7 items-center justify-center rounded-sm hover:bg-petrol-700">
                <X size={15} aria-hidden="true"/>
              </button>
            </div>
          </div>
          <ChatWindow compact/>
        </div>) : null}

      <button type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? "Hide AI Assistant" : "Open SpareLink AI Assistant"} className="inline-flex h-12 items-center gap-2 rounded-pill border border-petrol-800 bg-petrol-700 px-4 text-sm font-semibold text-paper-raised shadow-dialog transition-colors hover:bg-petrol-800">
        {open ? <X size={18} aria-hidden="true"/> : <MessageSquareText size={18} aria-hidden="true"/>}
        <span className="hidden sm:inline">{open ? "Close" : "AI Assistant"}</span>
      </button>
    </div>);
}
