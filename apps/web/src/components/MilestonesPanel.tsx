import { useState } from "react";
import type { FormEvent } from "react";

import type { EscrowDto, Milestone } from "@montipie/shared";

import { Button, Card, Pill, TextInput } from "./ui";

function MilestoneRow({
  escrow,
  milestone,
  index,
  address,
  busy,
  onChangeStatus,
  onApprove,
}: {
  escrow: EscrowDto;
  milestone: Milestone;
  index: number;
  address: string;
  busy: string | null;
  onChangeStatus: (
    index: number,
    status: string,
    evidence: string,
  ) => Promise<void>;
  onApprove: (index: number) => Promise<void>;
}) {
  const [status, setStatus] = useState(milestone.status || "Completed");
  const [evidence, setEvidence] = useState(milestone.evidence);

  const isProvider = address === escrow.roles.service_provider;
  const isApprover = address === escrow.roles.approver;
  const frozen = escrow.flags.released || escrow.flags.resolved;
  const updating = busy === `status-${index}`;
  const approving = busy === `approve-${index}`;

  const handleStatus = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onChangeStatus(index, status.trim(), evidence.trim());
  };

  return (
    <article className={`milestone ${milestone.approved ? "is-approved" : ""}`}>
      <header>
        <div className="milestone-title">
          <span className="index">{index + 1}</span>
          <div>
            <h4>{milestone.description}</h4>
            <span className="muted">Status: {milestone.status || "—"}</span>
          </div>
        </div>
        <Pill tone={milestone.approved ? "success" : "neutral"}>
          {milestone.approved ? "Approved" : "Pending"}
        </Pill>
      </header>

      {milestone.evidence ? (
        <p className="evidence">
          <span className="mini-label">Evidence</span>
          {milestone.evidence}
        </p>
      ) : null}

      {isProvider && !frozen ? (
        <form className="inline-form" onSubmit={handleStatus}>
          <TextInput
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            placeholder="New status"
            aria-label={`Milestone ${index + 1} status`}
            required
          />
          <TextInput
            value={evidence}
            onChange={(event) => setEvidence(event.target.value)}
            placeholder="Evidence URL or note"
            aria-label={`Milestone ${index + 1} evidence`}
          />
          <Button
            type="submit"
            variant="subtle"
            loading={updating}
            disabled={busy !== null && !updating}
          >
            Update status
          </Button>
        </form>
      ) : null}

      {isApprover && !milestone.approved && !frozen ? (
        <div className="milestone-actions">
          <Button
            onClick={() => void onApprove(index)}
            loading={approving}
            disabled={busy !== null && !approving}
          >
            Approve milestone
          </Button>
        </div>
      ) : null}

      {frozen ? (
        <p className="fineprint">
          Milestones are frozen because the escrow is{" "}
          {escrow.flags.released ? "released" : "resolved"}.
        </p>
      ) : null}
    </article>
  );
}

export function MilestonesPanel({
  escrow,
  address,
  busy,
  onChangeStatus,
  onApprove,
}: {
  escrow: EscrowDto;
  address: string;
  busy: string | null;
  onChangeStatus: (
    index: number,
    status: string,
    evidence: string,
  ) => Promise<void>;
  onApprove: (index: number) => Promise<void>;
}) {
  return (
    <Card
      title="Milestones"
      subtitle="The service provider submits progress; the approver signs off."
      actions={
        <Pill tone="neutral">
          {escrow.milestones.filter((milestone) => milestone.approved).length}/
          {escrow.milestones.length} approved
        </Pill>
      }
    >
      <div className="milestone-list">
        {escrow.milestones.map((milestone, index) => (
          <MilestoneRow
            key={`${index}-${milestone.description}`}
            escrow={escrow}
            milestone={milestone}
            index={index}
            address={address}
            busy={busy}
            onChangeStatus={onChangeStatus}
            onApprove={onApprove}
          />
        ))}
      </div>
    </Card>
  );
}
