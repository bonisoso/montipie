import type { ApiConfig, EscrowState } from "@montipie/shared";

import {
  bpsToPercent,
  escrowStatus,
  formatAmount,
  shortAddress,
} from "../lib/format";
import { AddressBadge, Card, Pill } from "./ui";

const ROLE_LABELS: Record<string, string> = {
  approver: "Approver",
  service_provider: "Service provider",
  platform: "Platform",
  release_signer: "Release signer",
  dispute_resolver: "Dispute resolver",
  receiver: "Receiver",
};

export function EscrowOverview({
  config,
  address,
  state,
}: {
  config: ApiConfig;
  address: string;
  state: EscrowState;
}) {
  const escrow = state.escrow;

  if (!escrow) {
    return null;
  }

  const status = escrowStatus(escrow.flags);
  const decimals = state.decimals ?? 7;
  const approved = escrow.milestones.filter(
    (milestone) => milestone.approved,
  ).length;
  const progress =
    escrow.milestones.length > 0
      ? Math.round((approved / escrow.milestones.length) * 100)
      : 0;
  const myRoles = Object.entries(escrow.roles)
    .filter(([, value]) => value === address)
    .map(([key]) => ROLE_LABELS[key] ?? key);

  return (
    <Card className="overview">
      <div className="overview-head">
        <div>
          <span className="eyebrow">{escrow.engagement_id}</span>
          <h1>{escrow.title}</h1>
          <p className="muted">{escrow.description || "No description"}</p>
        </div>
        <div className="overview-status">
          <Pill tone={status.tone}>{status.label}</Pill>
          {myRoles.length > 0 ? (
            <Pill tone="info">You: {myRoles.join(" · ")}</Pill>
          ) : null}
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="mini-label">Escrow amount</span>
          <strong>
            {formatAmount(escrow.amount, decimals)}{" "}
            <small>tokens</small>
          </strong>
        </div>
        <div className="stat">
          <span className="mini-label">Contract balance</span>
          <strong>
            {formatAmount(state.balance, decimals)} <small>tokens</small>
          </strong>
        </div>
        <div className="stat">
          <span className="mini-label">Platform fee</span>
          <strong>{bpsToPercent(escrow.platform_fee)}</strong>
        </div>
        <div className="stat">
          <span className="mini-label">Milestones</span>
          <strong>
            {approved} / {escrow.milestones.length} approved
          </strong>
        </div>
      </div>

      <div className="progress" aria-label={`${progress}% approved`}>
        <span style={{ width: `${progress}%` }} />
      </div>

      <div className="meta-grid">
        <div>
          <span className="mini-label">Contract</span>
          <AddressBadge
            value={state.contractId}
            href={`${config.explorerUrl}/contract/${state.contractId}`}
          />
        </div>
        <div>
          <span className="mini-label">Trustline</span>
          <AddressBadge
            value={escrow.trustline.address}
            href={`${config.explorerUrl}/contract/${escrow.trustline.address}`}
          />
        </div>
        <div>
          <span className="mini-label">Decimals</span>
          <code>{decimals}</code>
        </div>
        <div>
          <span className="mini-label">Receiver memo</span>
          <code>{escrow.receiver_memo}</code>
        </div>
      </div>

      <div className="roles-grid">
        {Object.entries(escrow.roles).map(([key, value]) => (
          <div className="role" key={key}>
            <span className="mini-label">{ROLE_LABELS[key] ?? key}</span>
            <AddressBadge
              value={value}
              href={`${config.explorerUrl}/account/${value}`}
            />
            {value === address ? (
              <span className="you-dot" title="This is your connected wallet" />
            ) : null}
          </div>
        ))}
      </div>

      <p className="fineprint">
        Reading as <code>{shortAddress(address)}</code>. Amounts are shown in
        token units; for XLM that is 7 decimals (stroops).
      </p>
    </Card>
  );
}
