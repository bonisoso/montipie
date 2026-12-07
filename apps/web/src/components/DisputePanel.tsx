import { useState } from "react";
import type { FormEvent } from "react";

import type {
  ApiConfig,
  Distribution,
  EscrowDto,
  EscrowState,
} from "@montipie/shared";

import { formatAmount } from "../lib/format";
import {
  Alert,
  Button,
  Card,
  Field,
  Pill,
  TextInput,
} from "./ui";

type DistributionDraft = {
  id: string;
  address: string;
  amount: string;
};

type Mode = "resolve" | "withdraw";

function newRow(): DistributionDraft {
  return { id: crypto.randomUUID(), address: "", amount: "" };
}

export function DisputePanel({
  config,
  escrow,
  address,
  state,
  busy,
  onDispute,
  onResolve,
  onWithdraw,
}: {
  config: ApiConfig;
  escrow: EscrowDto;
  address: string;
  state: Pick<EscrowState, "balance" | "decimals">;
  busy: string | null;
  onDispute: () => Promise<void>;
  onResolve: (
    distributions: Distribution[],
    protocolFeeAddress: string,
  ) => Promise<void>;
  onWithdraw: (
    distributions: Distribution[],
    protocolFeeAddress: string,
  ) => Promise<void>;
}) {
  const [feeAddress, setFeeAddress] = useState(config.protocolFeeAddress);
  const [rows, setRows] = useState<DistributionDraft[]>([newRow()]);
  const [mode, setMode] = useState<Mode>("resolve");
  const [error, setError] = useState<string | null>(null);

  const decimals = state.decimals ?? 7;
  const isResolver = address === escrow.roles.dispute_resolver;
  const isRole = Object.values(escrow.roles).includes(address);
  const active = !escrow.flags.released && !escrow.flags.resolved && !escrow.flags.disputed;
  const canDispute = active && isRole && !isResolver;
  const canResolve = escrow.flags.disputed && isResolver;
  const canWithdraw =
    (escrow.flags.disputed || escrow.flags.released || escrow.flags.resolved) &&
    isResolver;

  const effectiveMode: Mode = canResolve ? mode : "withdraw";

  const updateRow = (id: string, patch: Partial<DistributionDraft>) => {
    setRows((previous) =>
      previous.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  };

  const buildDistributions = (): Distribution[] => {
    const entries = rows
      .map((row) => ({
        address: row.address.trim(),
        amount: row.amount.trim(),
      }))
      .filter((row) => row.address || row.amount);

    if (entries.length === 0) {
      throw new Error("Add at least one distribution");
    }

    for (const [index, entry] of entries.entries()) {
      if (!entry.address) {
        throw new Error(`Distribution ${index + 1} needs an address`);
      }
      if (!/^\d+$/.test(entry.amount) || BigInt(entry.amount) <= 0n) {
        throw new Error(
          `Distribution ${index + 1} needs a positive integer amount`,
        );
      }
    }

    return entries;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!feeAddress.trim()) {
      setError("Protocol fee address is required");
      return;
    }

    try {
      const distributions = buildDistributions();
      setError(null);

      if (effectiveMode === "resolve") {
        await onResolve(distributions, feeAddress.trim());
      } else {
        await onWithdraw(distributions, feeAddress.trim());
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : String(submitError),
      );
    }
  };

  return (
    <Card
      title="Disputes"
      subtitle="Open a dispute or distribute escrowed funds as the resolver."
      actions={
        <Pill tone={escrow.flags.disputed ? "danger" : "neutral"}>
          {escrow.flags.disputed ? "Disputed" : "No dispute"}
        </Pill>
      }
    >
      {error ? <Alert tone="error">{error}</Alert> : null}

      {canDispute ? (
        <div className="stack">
          <p className="muted">
            Any role except the dispute resolver can freeze the escrow and ask
            the resolver to distribute funds.
          </p>
          <Button
            variant="danger"
            loading={busy === "dispute"}
            disabled={busy !== null && busy !== "dispute"}
            onClick={() => {
              void onDispute();
            }}
          >
            Open dispute
          </Button>
        </div>
      ) : null}

      {canResolve || canWithdraw ? (
        <form className="stack" onSubmit={submit}>
          {canResolve && canWithdraw ? (
            <div className="segmented">
              <button
                type="button"
                className={mode === "resolve" ? "is-active" : ""}
                onClick={() => setMode("resolve")}
              >
                Resolve dispute
              </button>
              <button
                type="button"
                className={mode === "withdraw" ? "is-active" : ""}
                onClick={() => setMode("withdraw")}
              >
                Withdraw remaining
              </button>
            </div>
          ) : null}

          <p className="muted">
            {effectiveMode === "resolve"
              ? "Resolving requires the distribution total to equal the contract balance exactly."
              : "Withdrawing allows a total less than or equal to the contract balance."}
          </p>

          <div className="amount-row">
            <div>
              <span className="mini-label">Balance</span>
              <strong>
                {formatAmount(state.balance, decimals)}{" "}
                <small>tokens</small>
              </strong>
            </div>
          </div>

          <Field
            label="Protocol fee address"
            hint="Receives the 0.3% protocol fee"
          >
            <TextInput
              value={feeAddress}
              onChange={(event) => setFeeAddress(event.target.value)}
              placeholder="G..."
            />
          </Field>

          <div className="distribution-list">
            {rows.map((row, index) => (
              <div className="distribution-row" key={row.id}>
                <TextInput
                  value={row.address}
                  onChange={(event) =>
                    updateRow(row.id, { address: event.target.value })
                  }
                  placeholder={`Recipient ${index + 1} (G...)`}
                />
                <TextInput
                  value={row.amount}
                  onChange={(event) =>
                    updateRow(row.id, { amount: event.target.value })
                  }
                  placeholder="Amount (base units)"
                  inputMode="numeric"
                />
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setRows((previous) =>
                      previous.filter((item) => item.id !== row.id),
                    )
                  }
                  disabled={rows.length === 1}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>

          <div className="form-actions">
            <Button
              type="button"
              variant="subtle"
              onClick={() => setRows((previous) => [...previous, newRow()])}
              disabled={rows.length >= 50}
            >
              Add recipient
            </Button>
            <Button
              type="submit"
              loading={busy === "resolve" || busy === "withdraw"}
              disabled={
                busy !== null && busy !== "resolve" && busy !== "withdraw"
              }
            >
              {effectiveMode === "resolve"
                ? "Resolve dispute"
                : "Withdraw remaining"}
            </Button>
          </div>
        </form>
      ) : null}

      {!canDispute && !canResolve && !canWithdraw ? (
        <p className="muted">
          {isResolver
            ? "No action needed right now."
            : "Only the dispute resolver can resolve or withdraw funds."}
        </p>
      ) : null}
    </Card>
  );
}
