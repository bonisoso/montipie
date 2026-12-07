import { useState } from "react";
import type { FormEvent } from "react";

import type { EscrowDto, NetworkName, Roles } from "@montipie/shared";

import {
  Alert,
  Button,
  Card,
  Field,
  Pill,
  TextArea,
  TextInput,
} from "./ui";

type MilestoneDraft = {
  id: string;
  description: string;
  status: string;
  evidence: string;
};

const ROLE_FIELDS: Array<{ key: keyof Roles; label: string; hint: string }> = [
  {
    key: "approver",
    label: "Approver",
    hint: "Client or reviewer who approves milestones",
  },
  {
    key: "service_provider",
    label: "Service provider",
    hint: "Freelancer or team doing the work",
  },
  {
    key: "platform",
    label: "Platform",
    hint: "Admin address for updates and platform fees",
  },
  {
    key: "release_signer",
    label: "Release signer",
    hint: "Address authorized to release funds",
  },
  {
    key: "dispute_resolver",
    label: "Dispute resolver",
    hint: "Arbiter for dispute resolution",
  },
  {
    key: "receiver",
    label: "Receiver",
    hint: "Final recipient of released funds",
  },
];

const emptyRoles: Roles = {
  approver: "",
  service_provider: "",
  platform: "",
  release_signer: "",
  dispute_resolver: "",
  receiver: "",
};

function newMilestone(): MilestoneDraft {
  return {
    id: crypto.randomUUID(),
    description: "",
    status: "Pending",
    evidence: "",
  };
}

export function InitializeForm({
  contractId,
  network,
  busy,
  onSubmit,
}: {
  contractId: string;
  network: NetworkName;
  busy: boolean;
  onSubmit: (escrow: EscrowDto) => Promise<void>;
}) {
  const [engagementId, setEngagementId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [platformFee, setPlatformFee] = useState("300");
  const [receiverMemo, setReceiverMemo] = useState("0");
  const [trustline, setTrustline] = useState("");
  const [roles, setRoles] = useState<Roles>(emptyRoles);
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([
    newMilestone(),
  ]);
  const [localError, setLocalError] = useState<string | null>(null);

  const updateRole = (key: keyof Roles, value: string) => {
    setRoles((previous) => ({ ...previous, [key]: value }));
  };

  const updateMilestone = (id: string, patch: Partial<MilestoneDraft>) => {
    setMilestones((previous) =>
      previous.map((milestone) =>
        milestone.id === id ? { ...milestone, ...patch } : milestone,
      ),
    );
  };

  const validate = (): string | null => {
    if (!engagementId.trim()) {
      return "Engagement id is required";
    }
    if (!title.trim()) {
      return "Title is required";
    }
    if (!/^\d+$/.test(amount) || BigInt(amount) <= 0n) {
      return "Amount must be a positive integer in base units (stroops for XLM)";
    }

    const fee = Number(platformFee);
    if (!Number.isInteger(fee) || fee < 0 || fee > 9900) {
      return "Platform fee must be an integer between 0 and 9900 bps";
    }

    const memo = Number(receiverMemo);
    if (!Number.isInteger(memo) || memo < 0 || memo > 4294967295) {
      return "Receiver memo must be a valid u32 integer";
    }

    for (const field of ROLE_FIELDS) {
      if (!roles[field.key].trim()) {
        return `${field.label} address is required`;
      }
    }

    if (!trustline.trim()) {
      return "Trustline token contract address is required";
    }

    if (milestones.length === 0) {
      return "Add at least one milestone";
    }

    for (const [index, milestone] of milestones.entries()) {
      if (!milestone.description.trim()) {
        return `Milestone ${index + 1} needs a description`;
      }
    }

    return null;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validate();

    if (validation) {
      setLocalError(validation);
      return;
    }

    setLocalError(null);

    const escrow: EscrowDto = {
      engagement_id: engagementId.trim(),
      title: title.trim(),
      description: description.trim(),
      amount: amount.trim(),
      platform_fee: Number(platformFee),
      receiver_memo: Number(receiverMemo),
      trustline: { address: trustline.trim() },
      roles: {
        approver: roles.approver.trim(),
        service_provider: roles.service_provider.trim(),
        platform: roles.platform.trim(),
        release_signer: roles.release_signer.trim(),
        dispute_resolver: roles.dispute_resolver.trim(),
        receiver: roles.receiver.trim(),
      },
      milestones: milestones.map((milestone, index) => ({
        description:
          milestone.description.trim() || `Milestone ${index + 1}`,
        status: milestone.status.trim() || "Pending",
        evidence: milestone.evidence.trim(),
        approved: false,
      })),
      flags: { disputed: false, released: false, resolved: false },
    };

    await onSubmit(escrow);
  };

  return (
    <Card
      title="Initialize escrow"
      subtitle="The configured contract has no escrow state yet. Create it below."
      actions={<Pill tone={network === "mainnet" ? "success" : "info"}>{network.toUpperCase()}</Pill>}
    >
      <div className="contract-note">
        <span className="mini-label">Contract</span>
        <code>{contractId || "ESCROW_CONTRACT_ID is not set"}</code>
      </div>

      {localError ? <Alert tone="error">{localError}</Alert> : null}

      <form className="form" onSubmit={handleSubmit}>
        <div className="form-grid two">
          <Field label="Engagement id" hint="Unique id for this engagement">
            <TextInput
              value={engagementId}
              onChange={(event) => setEngagementId(event.target.value)}
              placeholder="engagement-2026-001"
              required
            />
          </Field>
          <Field label="Title">
            <TextInput
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Website redesign"
              required
            />
          </Field>
        </div>

        <Field label="Description">
          <TextArea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Scope, deliverables, and any context both parties need."
            rows={3}
          />
        </Field>

        <div className="form-grid three">
          <Field
            label="Total amount"
            hint="Base units (stroops for XLM)"
          >
            <TextInput
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="10000000"
              inputMode="numeric"
              required
            />
          </Field>
          <Field label="Platform fee" hint="Basis points (300 = 3%)">
            <TextInput
              value={platformFee}
              onChange={(event) => setPlatformFee(event.target.value)}
              placeholder="300"
              inputMode="numeric"
            />
          </Field>
          <Field label="Receiver memo" hint="u32, usually 0">
            <TextInput
              value={receiverMemo}
              onChange={(event) => setReceiverMemo(event.target.value)}
              placeholder="0"
              inputMode="numeric"
            />
          </Field>
        </div>

        <Field
          label="Trustline token contract"
          hint="Stellar Asset Contract address for XLM or your token (C...)"
        >
          <TextInput
            value={trustline}
            onChange={(event) => setTrustline(event.target.value)}
            placeholder="CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"
            required
          />
        </Field>

        <div>
          <h3 className="section-title">Roles</h3>
          <div className="form-grid two">
            {ROLE_FIELDS.map((field) => (
              <Field key={field.key} label={field.label} hint={field.hint}>
                <TextInput
                  value={roles[field.key]}
                  onChange={(event) => updateRole(field.key, event.target.value)}
                  placeholder="G..."
                  required
                />
              </Field>
            ))}
          </div>
        </div>

        <div>
          <div className="section-heading">
            <h3 className="section-title">Milestones</h3>
            <Button
              type="button"
              variant="subtle"
              onClick={() =>
                setMilestones((previous) => [...previous, newMilestone()])
              }
              disabled={milestones.length >= 50}
            >
              Add milestone
            </Button>
          </div>

          <div className="milestone-editor">
            {milestones.map((milestone, index) => (
              <div className="milestone-edit-row" key={milestone.id}>
                <span className="index">{index + 1}</span>
                <TextInput
                  value={milestone.description}
                  onChange={(event) =>
                    updateMilestone(milestone.id, {
                      description: event.target.value,
                    })
                  }
                  placeholder={`Milestone ${index + 1} description`}
                  required
                />
                <TextInput
                  value={milestone.status}
                  onChange={(event) =>
                    updateMilestone(milestone.id, { status: event.target.value })
                  }
                  placeholder="Status (Pending)"
                />
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setMilestones((previous) =>
                      previous.filter((item) => item.id !== milestone.id),
                    )
                  }
                  disabled={milestones.length === 1}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="form-actions">
          <Button type="submit" loading={busy}>
            Initialize escrow
          </Button>
          <span className="muted">
            You will be asked to sign the initialization transaction.
          </span>
        </div>
      </form>
    </Card>
  );
}
