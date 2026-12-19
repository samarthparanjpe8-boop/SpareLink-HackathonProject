"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";

import { Badge } from "@/components/common/Badge";
import { useTheme } from "@/providers/ThemeProvider";

export function ThemeToggleCard() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <section className="rounded-md border border-line bg-paper-raised p-5 shadow-card">
      <div className="flex items-center justify-between gap-2 border-b border-line-soft pb-3">
        <div className="flex items-center gap-2">
          {isDark ? (
            <Moon size={16} aria-hidden="true" className="text-petrol-700" />
          ) : (
            <Sun size={16} aria-hidden="true" className="text-petrol-700" />
          )}
          <h2 className="font-display text-xl font-bold text-ink">Appearance</h2>
        </div>
        <Badge tone={isDark ? "primary" : "neutral"} size="sm">
          {isDark ? "Dark mode" : "Light mode"}
        </Badge>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink">Dark mode</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Switch between SpareLink&rsquo;s warm paper light theme and low-glare industrial dark theme.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label="Toggle dark mode"
          onClick={toggleTheme}
          className={`inline-flex h-9 items-center gap-2 rounded-md border px-3.5 text-xs font-semibold transition-colors ${
            isDark
              ? "border-petrol-600 bg-petrol-600 text-paper-raised hover:bg-petrol-700"
              : "border-line-strong bg-paper-elevated text-ink hover:border-ink hover:bg-paper-sunk"
          }`}
        >
          {isDark ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
          <span>{isDark ? "Switch to light" : "Switch to dark"}</span>
          <span
            aria-hidden="true"
            className={`relative ml-1 inline-flex h-5 w-9 shrink-0 items-center rounded-pill border transition-colors ${
              isDark ? "border-petrol-400 bg-petrol-800" : "border-line-strong bg-paper-sunk"
            }`}
          >
            <span
              className={`size-3.5 rounded-pill bg-white transition-transform ${
                isDark ? "translate-x-4" : "translate-x-0.5"
              }`}
            />
          </span>
        </button>
      </div>
    </section>
  );
}
