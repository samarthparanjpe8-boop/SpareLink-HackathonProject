"use client";

import * as React from "react";
import { Info } from "lucide-react";

/**
 * Safe, lightweight renderer for AI Assistant prose.
 * Renders headings, dividers, disclaimer notes, nested bullet lists, inline
 * bold/italic text, and monospaced part-number chips without using
 * dangerouslySetInnerHTML or adding a Markdown dependency.
 */
function renderInline(text, keyPrefix) {
  const parts = [];
  // Matches `code`, **bold**, or *italic*
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g;
  let lastIndex = 0;
  let match;
  let tokenIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;
    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key}
          className="part-number mx-0.5 rounded-xs border border-line bg-paper px-1.5 py-0.5 text-[11px] font-semibold text-petrol-800"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key} className="font-semibold text-ink">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key} className="italic text-ink-secondary">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function renderStatusHint(raw) {
  if (/\bhigh risk\b/i.test(raw)) {
    return (
      <span className="ml-1.5 inline-flex items-center rounded-xs border border-danger-line bg-danger-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-danger">
        High risk
      </span>
    );
  }
  if (/\bmedium risk\b/i.test(raw)) {
    return (
      <span className="ml-1.5 inline-flex items-center rounded-xs border border-amber-line bg-amber-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-amber-ink">
        Medium risk
      </span>
    );
  }
  if (/due\s*\/\s*past due|overdue/i.test(raw)) {
    return (
      <span className="ml-1.5 inline-flex items-center rounded-xs border border-signal-line bg-signal-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.05em] text-signal-strong">
        Due now
      </span>
    );
  }
  return null;
}

function stripRiskPhrase(line) {
  return line
    .replace(/\s*\(\s*(high risk|medium risk|due\/past due)[^)]*\)/gi, "")
    .trim();
}

export function ChatMessageBody({ content, inverted = false }) {
  if (!content) return null;
  if (inverted) {
    return <p className="whitespace-pre-wrap text-sm leading-relaxed">{content}</p>;
  }

  const lines = String(content).replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let listItems = [];
  let blockKey = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const key = `list-${blockKey++}`;
    blocks.push(
      <ul key={key} className="space-y-2">
        {listItems.map((group, gIdx) => (
          <li key={`${key}-g-${gIdx}`} className="rounded-sm border border-line-soft bg-paper-raised/70 px-3 py-2">
            <div className="flex items-start gap-2 text-sm leading-snug text-ink">
              <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-pill bg-petrol-600" />
              <div className="min-w-0 flex-1">
                <span>{renderInline(stripRiskPhrase(group.text), `${key}-t-${gIdx}`)}</span>
                {renderStatusHint(group.text)}
              </div>
            </div>
            {group.children.length > 0 ? (
              <dl className="mt-2 grid gap-1.5 border-t border-line-soft pt-2 sm:grid-cols-2">
                {group.children.map((sub, sIdx) => {
                  const kv = /^\*\*([^*:]+):?\*\*:?\s*(.+)$/.exec(sub.trim());
                  if (kv) {
                    const label = kv[1].replace(/:$/, "").trim();
                    const rawVal = kv[2].trim();
                    return (
                      <div key={`${key}-s-${gIdx}-${sIdx}`} className="flex flex-wrap items-center gap-x-1.5 text-xs">
                        <dt className="spec-label text-ink-muted">{label}</dt>
                        <dd className="font-medium text-ink">
                          {renderInline(stripRiskPhrase(rawVal), `${key}-kv-${gIdx}-${sIdx}`)}
                          {renderStatusHint(rawVal)}
                        </dd>
                      </div>
                    );
                  }
                  return (
                    <div key={`${key}-s-${gIdx}-${sIdx}`} className="text-xs text-ink-secondary sm:col-span-2">
                      {renderInline(sub, `${key}-sub-${gIdx}-${sIdx}`)}
                    </div>
                  );
                })}
              </dl>
            ) : null}
          </li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      flushList();
      continue;
    }

    if (/^-{3,}$/.test(trimmed) || /^\*{3,}$/.test(trimmed)) {
      flushList();
      blocks.push(<hr key={`hr-${blockKey++}`} className="my-2 border-line-soft" />);
      continue;
    }

    const headingMatch = /^#{1,4}\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      flushList();
      blocks.push(
        <h4
          key={`h-${blockKey++}`}
          className="flex items-center gap-2 border-b border-line-soft pb-1 pt-1 font-mono text-2xs font-semibold uppercase tracking-[0.07em] text-petrol-700"
        >
          <span aria-hidden="true" className="h-3 w-0.5 rounded-pill bg-petrol-600" />
          {renderInline(headingMatch[1].replace(/^\d+\.\s*/, ""), `hk-${blockKey}`)}
        </h4>,
      );
      continue;
    }

    const bulletMatch = /^(\s*)([*\-•])\s+(.+)$/.exec(raw);
    if (bulletMatch) {
      const indent = bulletMatch[1].length;
      const body = bulletMatch[3].trim();
      if (indent >= 2 && listItems.length > 0) {
        listItems[listItems.length - 1].children.push(body);
      } else {
        listItems.push({ text: body, children: [] });
      }
      continue;
    }

    flushList();

    // Styled disclaimer / note callout
    const plainNote = trimmed.replace(/^\*+|\*+$/g, "").trim();
    if (/^note:/i.test(plainNote)) {
      blocks.push(
        <div
          key={`note-${blockKey++}`}
          className="flex items-start gap-2 rounded-sm border border-steel-line bg-steel-soft px-3 py-2 text-xs leading-relaxed text-steel"
        >
          <Info size={13} aria-hidden="true" className="mt-0.5 shrink-0" />
          <p>{renderInline(plainNote, `nt-${blockKey}`)}</p>
        </div>,
      );
      continue;
    }

    blocks.push(
      <p key={`p-${blockKey++}`} className="text-sm leading-relaxed text-ink">
        {renderInline(trimmed, `pk-${blockKey}`)}
      </p>,
    );
  }

  flushList();

  return <div className="space-y-2.5">{blocks}</div>;
}
