import * as React from "react";
import Link from "next/link";

import { INDUSTRIES } from "@/constants/industries";
import { AUTH_ROUTES, PUBLIC_NAV_ITEMS, PUBLIC_ROUTES } from "@/constants/routes";
import { getCopyrightYear } from "@/lib/site";

import { BrandLogo } from "./BrandLogo";

const FACTORY_LINKS: readonly { label: string; href: string }[] = [
  { label: "Register your factory", href: AUTH_ROUTES.registerFactory },
  { label: "Sign in", href: AUTH_ROUTES.login },
  { label: "Find spare parts", href: `${AUTH_ROUTES.login}?from=%2Ffactory%2Fparts` },
  { label: "My requests", href: `${AUTH_ROUTES.login}?from=%2Ffactory%2Frequests` },
];

const SUPPLIER_LINKS: readonly { label: string; href: string }[] = [
  { label: "Register your business", href: AUTH_ROUTES.registerSupplier },
  { label: "Sign in", href: AUTH_ROUTES.login },
  { label: "List your inventory", href: `${AUTH_ROUTES.login}?from=%2Fsupplier%2Finventory%2Fnew` },
  { label: "Incoming requests", href: `${AUTH_ROUTES.login}?from=%2Fsupplier%2Frequests` },
];

/** Optional public contact address; rendered only when configured in the environment. */
const CONTACT_EMAIL = (process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "").trim();

function FooterLinkColumn({
  title,
  links,
}: {
  title: string;
  links: readonly { label: string; href: string }[];
}) {
  return (
    <div>
      <h2 className="spec-label text-blueprint-line">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={`${title}-${link.href}-${link.label}`}>
            <Link
              href={link.href}
              className="text-sm text-blueprint-ink/85 underline-offset-4 transition-colors hover:text-paper-raised hover:underline"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Public site footer (section 5.1, item 14): platform navigation, entry points
 * for factories and suppliers, the ten industry quick links as an indexed
 * catalogue, the tagline and a quiet legal strip.
 */
export async function Footer() {
  const year = await getCopyrightYear();

  return (
    <footer className="blueprint-grid-dark border-t border-petrol-900 bg-blueprint text-blueprint-ink">
      <div className="mx-auto max-w-shell px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Link href={PUBLIC_ROUTES.home} aria-label="SpareLink home" className="inline-flex rounded-sm">
              <BrandLogo variant="light" size="lg" />
            </Link>
            <p className="mt-5 max-w-xs font-display text-2xl font-bold leading-[1.1] text-paper-raised">
              Find the Part. Reduce the Stoppage.
            </p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-blueprint-ink/80">
              Industry-specific discovery of industrial spare parts and verified suppliers, with
              procurement tracking and demand intelligence for factories and suppliers.
            </p>
            <p className="spec-label mt-6 text-blueprint-line">
              {INDUSTRIES.length} industry verticals · 8 supplier classifications
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            <FooterLinkColumn title="Platform" links={PUBLIC_NAV_ITEMS} />
            <FooterLinkColumn title="For factories" links={FACTORY_LINKS} />
            <FooterLinkColumn title="For suppliers" links={SUPPLIER_LINKS} />
          </div>
        </div>

        <div className="mt-12 border-t border-petrol-800 pt-8">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="spec-label text-blueprint-line">Industries we cover</h2>
            <Link
              href={PUBLIC_ROUTES.industries}
              className="font-mono text-2xs font-semibold uppercase tracking-[0.08em] text-blueprint-ink underline-offset-4 transition-colors hover:text-paper-raised hover:underline"
            >
              All industries
            </Link>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {INDUSTRIES.map((industry) => (
              <li key={industry.slug}>
                <Link
                  href={PUBLIC_ROUTES.industryDetail(industry.slug)}
                  className="group flex items-baseline gap-2.5 text-sm text-blueprint-ink/85 transition-colors hover:text-paper-raised"
                >
                  <span
                    aria-hidden="true"
                    className="w-3 shrink-0 font-mono text-2xs font-semibold tracking-[0.08em] text-blueprint-line"
                  >
                    {industry.code}
                  </span>
                  <span className="leading-snug">{industry.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-petrol-800 pt-6 text-xs text-blueprint-ink/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} SpareLink. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {CONTACT_EMAIL ? (
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="underline-offset-4 transition-colors hover:text-paper-raised hover:underline"
              >
                Contact · {CONTACT_EMAIL}
              </a>
            ) : null}
            <Link href={AUTH_ROUTES.login} className="underline-offset-4 transition-colors hover:text-paper-raised hover:underline">
              Sign in
            </Link>
            <Link
              href={AUTH_ROUTES.registerFactory}
              className="underline-offset-4 transition-colors hover:text-paper-raised hover:underline"
            >
              Register factory
            </Link>
            <Link
              href={AUTH_ROUTES.registerSupplier}
              className="underline-offset-4 transition-colors hover:text-paper-raised hover:underline"
            >
              Register supplier
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
