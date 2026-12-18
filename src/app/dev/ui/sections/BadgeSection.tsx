import {
  AvailabilityBadge,
  Badge,
  ConditionBadge,
  RequestStatusBadge,
  SupplierTypeBadge,
  TransactionStatusBadge,
  VerificationBadge,
} from "@/components/common";
import { REQUEST_STATUSES, SUPPLIER_TYPES } from "@/constants";

import {
  AVAILABILITY_STATUSES,
  BADGE_TONES,
  TRANSACTION_STATUSES,
  VERIFICATION_STATUSES,
} from "../bench-data";
import { Panel, Section } from "../bench-ui";

export function BadgeSection() {
  return (
    <Section
      id="badges"
      index="02"
      title="Badge"
      summary="Condition · verification · supplier type · request status"
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Generic tones"
          note="10 tones · mono uppercase · 2px corners"
          className="lg:col-span-2"
        >
          <div className="flex flex-wrap items-center gap-2">
            {BADGE_TONES.map(({ tone, label }) => (
              <Badge key={tone} tone={tone} size="md">
                {label}
              </Badge>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
            <span className="spec-label mr-2">Sizes & marker</span>
            <Badge tone="neutral" size="sm">
              Small
            </Badge>
            <Badge tone="primary" size="md">
              Medium
            </Badge>
            <Badge tone="signal" size="sm" marker>
              Low stock
            </Badge>
            <Badge tone="verified" size="md" marker>
              Verified
            </Badge>
            <Badge tone="amber" size="sm" marker>
              Refurbished
            </Badge>
            <Badge tone="outline" mono={false} size="md">
              Prose label
            </Badge>
          </div>
        </Panel>

        <Panel title="ConditionBadge" note="Amber is mandatory for Refurbished / Used">
          <div className="flex flex-wrap items-center gap-2">
            <ConditionBadge condition="new" size="md" />
            <ConditionBadge condition="refurbished" size="md" />
            <ConditionBadge condition="used" size="md" />
          </div>
          <div className="mt-4 space-y-2 border-t border-line-soft pt-4">
            <p className="spec-label">Refurbished &amp; used dealer listing</p>
            <div className="flex flex-wrap items-center gap-2">
              <SupplierTypeBadge type="refurbished_used" size="md" />
              <ConditionBadge condition="refurbished" supplierType="refurbished_used" size="md" />
            </div>
            <p className="text-xs leading-relaxed text-ink-muted">
              Every listing or card from a <span className="part-number">refurbished_used</span> dealer, or
              with a condition other than new, carries a prominent amber badge. Passing{" "}
              <span className="part-number">supplierType</span> forces amber.
            </p>
          </div>
        </Panel>

        <Panel title="VerificationBadge" note="4 verification states">
          <div className="flex flex-wrap items-center gap-2">
            {VERIFICATION_STATUSES.map((status) => (
              <VerificationBadge key={status} status={status} size="md" />
            ))}
          </div>
          <p className="mt-4 border-t border-line-soft pt-4 text-xs leading-relaxed text-ink-muted">
            Verified uses the green tone with a square marker. Pending uses steel-blue info; rejected uses
            danger. Unverified stays neutral so missing verification is not styled as an error.
          </p>
        </Panel>

        <Panel
          title="SupplierTypeBadge"
          note="8 canonical classifications · OEM highlighted · dealers highlighted"
          className="lg:col-span-2"
        >
          <div className="flex flex-wrap items-center gap-2">
            {SUPPLIER_TYPES.map((type) => (
              <SupplierTypeBadge key={type.code} type={type.code} size="md" />
            ))}
          </div>
          <div className="mt-4 border-t border-line-soft pt-4">
            <p className="spec-label mb-2">Compact labels · dense tables &amp; cards</p>
            <div className="flex flex-wrap items-center gap-2">
              {SUPPLIER_TYPES.map((type) => (
                <SupplierTypeBadge key={type.code} type={type.code} compact />
              ))}
            </div>
          </div>
        </Panel>

        <Panel
          title="RequestStatusBadge"
          note="7 lifecycle states · tones come from requestStatuses.ts"
          className="lg:col-span-2"
        >
          <div className="flex flex-wrap items-center gap-2">
            {REQUEST_STATUSES.map((status) => (
              <RequestStatusBadge key={status} status={status} size="md" />
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            Pending → quoted → accepted → processing → completed. Rejected and cancelled are terminal.
            Accepting a request creates one confirmed transaction atomically on the server.
          </p>
        </Panel>

        <Panel
          title="Supporting lifecycle badges"
          note="Availability & transaction status"
          className="lg:col-span-2"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="spec-label mb-2">Availability</p>
              <div className="flex flex-wrap items-center gap-2">
                {AVAILABILITY_STATUSES.map((status) => (
                  <AvailabilityBadge key={status} status={status} size="md" />
                ))}
              </div>
            </div>
            <div>
              <p className="spec-label mb-2">Transaction</p>
              <div className="flex flex-wrap items-center gap-2">
                {TRANSACTION_STATUSES.map((status) => (
                  <TransactionStatusBadge key={status} status={status} size="md" />
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </Section>
  );
}
