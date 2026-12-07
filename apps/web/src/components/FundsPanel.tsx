import { useState } from "react";
import type { FormEvent } from "react";

import type { ApiConfig, EscrowDto, EscrowState } from "@montipie/shared";

import { formatAmount } from "../lib/format";
import {
  Alert,
  Button,
  Card,
  Field,
  Pill,
  TextInput,
} from "./ui";

export function FundsPanel({
  config,
  escrow,
  address,
  state,
  busy,
  onFund,
  onRelease,
}: {
  config: ApiConfig;
  escrow: EscrowDto;
  address: string;
  state: Pick<EscrowState, "balance" | "decimals">;
  busy: string | null;
  onFund: (amount: string) => Promise<void>;
  onRelease: (protocolFeeAddress: string) => Promise<void>;
}) {
  const [fundAmount, setFundAmount] = useState("");
  const [feeAddress, setFeeAddress] = useState(config.protocolFeeAddress);
  const [error, setError] = useState<string | null>(null);

  const decimals = state.decimals ?? 7;
  const frozen = escrow.flags.released || escrow.flags.resolved;
  const allApproved = escrow.milestones.every((milestone) => milestone.approved);
  const isReleaseSigner = address === escrow.roles.release_signer;

  const handleFund = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d+$/.test(fundAmount) || BigInt(fundAmount) <= 0n) {
      setError("Enter a positive integer amount in base units");
      return;
    }
    setError(null);
    await onFund(fundAmount);
    setFundAmount("");
  };

  const handleRelease = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!feeAddress.trim()) {
      setError("Protocol fee address is required");
      return;
    }
    setError(null);
    await onRelease(feeAddress.trim());
  };

  return (
    <Card
      title="Funds"
      subtitle="Deposit into escrow, then release when every milestone is approved."
      actions={
        <Pill tone={frozen ? "success" : "neutral"}>
          {frozen
            ? escrow.flags.released
              ? "Released"
              : "Resolved"
            : "Open"}
        </Pill>
      }
    >
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="amount-row">
        <div>
          <span className="mini-label">Balance</span>
          <strong>
            {formatAmount(state.balance, decimals)}{" "}
            <small>tokens</small>
          </strong>
        </div>
        <div>
          <span className="mini-label">Target</span>
          <strong>
            {formatAmount(escrow.amount, decimals)}{" "}
            <small>tokens</small>
          </strong>
        </div>
      </div>

      {!frozen ? (
        <form className="stack" onSubmit={handleFund}>
          <h3 className="section-title">Fund escrow</h3>
          <Field label="Amount" hint="Base units (stroops for XLM)">
            <TextInput
              value={fundAmount}
              onChange={(event) => setFundAmount(event.target.value)}
              placeholder="10000000"
              inputMode="numeric"
            />
          </Field>
          <Button
            type="submit"
            loading={busy === "fund"}
            disabled={busy !== null && busy !== "fund"}
          >
            Fund escrow
          </Button>
        </form>
      ) : null}

      <form className="stack" onSubmit={handleRelease}>
        <h3 className="section-title">Release funds</h3>
        <p className="muted">
          {allApproved
            ? "All milestones are approved. The release signer can release funds."
            : "Every milestone must be approved before release."}
        </p>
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
        <Button
          type="submit"
          loading={busy === "release"}
          disabled={
            frozen || !allApproved || !isReleaseSigner || (busy !== null && busy !== "release")
          }
        >
          Release funds
        </Button>
        {!isReleaseSigner ? (
          <p className="fineprint">
            Connected wallet is not the release signer.
          </p>
        ) : null}
      </form>
    </Card>
  );
}
