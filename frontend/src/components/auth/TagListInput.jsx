"use client";
import * as React from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/common/Button";
import { fieldControlClass } from "@/components/common/fieldStyles";
export function TagListInput({ id, values, onChange, placeholder, suggestions = [] }) {
    const [draft, setDraft] = React.useState("");
    const addValue = (raw) => {
        const cleaned = raw.trim();
        if (!cleaned)
            return;
        if (!values.some((v) => v.toLowerCase() === cleaned.toLowerCase())) {
            onChange([...values, cleaned]);
        }
        setDraft("");
    };
    const removeValue = (target) => {
        onChange(values.filter((v) => v !== target));
    };
    return (<div className="space-y-2">
      <div className="flex gap-2">
        <input id={id} type="text" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addValue(draft);
            }
        }} placeholder={placeholder ?? "Type and press Enter"} className={fieldControlClass()}/>
        <Button type="button" variant="secondary" size="md" onClick={() => addValue(draft)} leftIcon={<Plus size={14} aria-hidden="true"/>}>
          Add
        </Button>
      </div>

      {values.length > 0 ? (<div className="flex flex-wrap gap-1.5">
          {values.map((val) => (<span key={val} className="inline-flex items-center gap-1 rounded-xs border border-petrol-200 bg-petrol-50 px-2 py-0.5 text-xs font-medium text-petrol-800">
              {val}
              <button type="button" onClick={() => removeValue(val)} aria-label={`Remove ${val}`} className="rounded-xs p-0.5 hover:bg-petrol-100">
                <X size={11} aria-hidden="true"/>
              </button>
            </span>))}
        </div>) : null}

      {suggestions.length > 0 ? (<div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="spec-label">Suggestions:</span>
          {suggestions
                .filter((s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()))
                .slice(0, 6)
                .map((s) => (<button key={s} type="button" onClick={() => addValue(s)} className="rounded-xs border border-dashed border-line-strong bg-paper px-1.5 py-0.5 text-2xs text-ink-muted hover:border-petrol-600 hover:text-petrol-800">
                + {s}
              </button>))}
        </div>) : null}
    </div>);
}
