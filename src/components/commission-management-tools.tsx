"use client";

import { useActionState } from "react";
import { formatAmount } from "@/lib/format-utils";
import {
  calculateCommissionAction,
  deactivateCommissionRuleAction,
  type CommissionCalculatorState,
  type CommissionDeactivationState,
} from "@/app/dashboard/(overview)/finance/commissions/actions";

const initialCalculatorState: CommissionCalculatorState = {};
const initialDeactivationState: CommissionDeactivationState = {};

function percentage(basisPoints: number) {
  return `${(basisPoints / 100).toFixed(2)}%`;
}

export function CommissionCalculator() {
  const [state, action, pending] = useActionState(calculateCommissionAction, initialCalculatorState);
  const calculation = state.calculation;

  return (
    <section aria-labelledby="commission-calculator-title" className="panel">
      <div className="panel-heading">
        <div>
          <h2 id="commission-calculator-title">Commission calculator</h2>
          <p>Estimate only. This read-only calculator does not create orders or change financial records.</p>
        </div>
      </div>
      <form action={action} className="filter-section commission-form">
        <div className="filter-group">
          <div>
            <label htmlFor="commission-product-id">Product UUID</label>
            <input id="commission-product-id" maxLength={36} name="product_id" pattern="[0-9a-fA-F-]{36}" required />
          </div>
          <div>
            <label htmlFor="commission-vendor-id">Vendor UUID</label>
            <input id="commission-vendor-id" maxLength={36} name="vendor_id" pattern="[0-9a-fA-F-]{36}" required />
          </div>
          <div>
            <label htmlFor="commission-line-total">Merchandise line total (NGN)</label>
            <input
              id="commission-line-total"
              inputMode="decimal"
              name="line_total_naira"
              pattern="(?:0|[1-9][0-9]*)(?:\.[0-9]{1,2})?"
              placeholder="12500.00"
              required
            />
          </div>
          <div>
            <label htmlFor="commission-evaluated-at">Evaluation timestamp (ISO-8601 with timezone)</label>
            <input
              defaultValue={`${new Date().toISOString().slice(0, 19)}Z`}
              id="commission-evaluated-at"
              name="evaluated_at"
              pattern="\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})"
              required
            />
          </div>
        </div>
        <button className="btn-primary" disabled={pending} type="submit">
          {pending ? "Calculating..." : "Calculate estimate"}
        </button>
      </form>

      {state.error ? <p className="error-message" role="alert">{state.error}</p> : null}
      {calculation ? (
        <dl aria-label="Estimated commission result" className="commission-result-grid">
          <div><dt>Selected rule</dt><dd>{calculation.selectedRuleId ?? "Legacy default fallback"}</dd></div>
          <div><dt>Scope</dt><dd>{calculation.scopeType}{calculation.scopeId ? ` · ${calculation.scopeId}` : ""}</dd></div>
          <div><dt>Rule version</dt><dd>{calculation.ruleVersion === 0 ? "Legacy fallback" : calculation.ruleVersion}</dd></div>
          <div><dt>Commission rate</dt><dd>{percentage(calculation.commissionBps)}</dd></div>
          <div><dt>Gross line total</dt><dd>{formatAmount(calculation.grossLineTotalKobo)}</dd></div>
          <div><dt>Base commission</dt><dd>{formatAmount(calculation.baseCommissionKobo)}</dd></div>
          <div><dt>Estimated commission</dt><dd>{formatAmount(calculation.commissionKobo)}</dd></div>
          <div><dt>Vendor subtotal</dt><dd>{formatAmount(calculation.vendorSubtotalKobo)}</dd></div>
          <div><dt>Minimum</dt><dd>{formatAmount(calculation.minimumCommissionKobo)}{calculation.minimumApplied ? " · applied" : ""}</dd></div>
          <div><dt>Maximum</dt><dd>{calculation.maximumCommissionKobo === null ? "No maximum" : `${formatAmount(calculation.maximumCommissionKobo)}${calculation.maximumApplied ? " · applied" : ""}`}</dd></div>
          {calculation.lineTotalCapApplied ? <div><dt>Line-total cap</dt><dd>Applied</dd></div> : null}
        </dl>
      ) : null}
    </section>
  );
}

export function CommissionRuleDeactivationForm() {
  const [state, action, pending] = useActionState(deactivateCommissionRuleAction, initialDeactivationState);

  return (
    <section aria-labelledby="commission-deactivation-title" className="panel">
      <div className="panel-heading">
        <div>
          <h2 id="commission-deactivation-title">Deactivate a rule</h2>
          <p>The current database does not permit rule listing in this app. Verify the rule UUID before continuing.</p>
        </div>
      </div>
      <form action={action} className="filter-section commission-form">
        <div className="filter-group">
          <div>
            <label htmlFor="commission-rule-id">Commission rule UUID</label>
            <input id="commission-rule-id" maxLength={36} name="rule_id" pattern="[0-9a-fA-F-]{36}" required />
          </div>
          <div>
            <label htmlFor="commission-change-reason">Change reason</label>
            <textarea id="commission-change-reason" maxLength={1000} minLength={1} name="change_reason" required rows={3} />
          </div>
        </div>
        <button className="btn-primary" disabled={pending} type="submit">
          {pending ? "Deactivating..." : "Deactivate rule"}
        </button>
      </form>
      {state.error ? <p className="error-message" role="alert">{state.error}</p> : null}
      {state.done ? <p className="vendor-review-notice" role="status">{state.done}</p> : null}
    </section>
  );
}
