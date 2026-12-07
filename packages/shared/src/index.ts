/**
 * Shared API types for the Montipie monorepo.
 *
 * These are type-only exports. The API serializes contract values into these
 * shapes (i128 values become decimal strings because JSON has no bigint).
 */

export type NetworkName = "testnet" | "mainnet" | "custom";

export interface Milestone {
  description: string;
  status: string;
  evidence: string;
  approved: boolean;
}

export interface Roles {
  approver: string;
  service_provider: string;
  platform: string;
  release_signer: string;
  dispute_resolver: string;
  receiver: string;
}

export interface Flags {
  disputed: boolean;
  released: boolean;
  resolved: boolean;
}

export interface Trustline {
  address: string;
}

export interface EscrowDto {
  engagement_id: string;
  title: string;
  roles: Roles;
  description: string;
  amount: string;
  platform_fee: number;
  milestones: Milestone[];
  flags: Flags;
  trustline: Trustline;
  receiver_memo: number;
}

export interface ApiConfig {
  network: NetworkName;
  networkPassphrase: string;
  rpcUrl: string;
  explorerUrl: string;
  contractId: string;
  protocolFeeAddress: string;
}

export interface EscrowState {
  initialized: boolean;
  contractId: string;
  escrow?: EscrowDto;
  /** Token balance of the escrow contract, in base units. */
  balance?: string;
  /** Decimals of the escrow trustline token. */
  decimals?: number;
}

export interface TxEnvelope {
  xdr: string;
  networkPassphrase: string;
  contractId: string;
}

export interface TxResult {
  hash: string;
  status: string;
  ledger?: number;
}

export interface Distribution {
  address: string;
  amount: string;
}

export interface BuildInitializeRequest {
  source: string;
  escrow: EscrowDto;
}

export interface BuildFundRequest {
  source: string;
  amount: string;
}

export interface BuildMilestoneStatusRequest {
  source: string;
  index: number;
  status: string;
  evidence?: string;
}

export interface BuildMilestoneApproveRequest {
  source: string;
  index: number;
}

export interface BuildReleaseRequest {
  source: string;
  protocolFeeAddress: string;
}

export interface BuildDisputeRequest {
  source: string;
}

export interface BuildResolveRequest {
  source: string;
  protocolFeeAddress: string;
  distributions: Distribution[];
}

export interface BuildWithdrawRequest {
  source: string;
  protocolFeeAddress: string;
  distributions: Distribution[];
}

export interface BuildUpdateEscrowRequest {
  source: string;
  escrow: EscrowDto;
}

export interface SubmitTxRequest {
  xdr: string;
}

/**
 * Friendly messages for `ContractError` codes returned by the Soroban
 * contract. Keep in sync with `contracts/escrow/src/error.rs`.
 */
export const CONTRACT_ERROR_MESSAGES: Record<number, string> = {
  1: "Amount cannot be equal to or less than zero.",
  2: "Escrow is already initialized.",
  3: "Escrow not found.",
  4: "Only the release signer can release escrow earnings.",
  5: "Every milestone must be approved before releasing funds.",
  6: "Escrow balance is not enough to send earnings.",
  7: "Only the platform address can execute this function.",
  8: "Only the service provider can change a milestone status.",
  9: "No milestones are defined.",
  10: "Invalid milestone index.",
  11: "Only the approver can approve milestones.",
  12: "Only the dispute resolver can execute this function.",
  13: "Escrow is already in dispute.",
  14: "Escrow is not in dispute.",
  15: "Insufficient funds for resolution.",
  16: "Escrow is open for dispute resolution.",
  17: "Operation would overflow.",
  18: "Operation would underflow.",
  19: "Division error.",
  22: "Escrow properties cannot change after a milestone is approved.",
  23: "Escrow already has funds.",
  24: "Escrow is already resolved.",
  25: "Too many escrows requested.",
  26: "You are not authorized to change the dispute flag.",
  27: "Cannot define more than 50 milestones.",
  28: "Approver and receiver funds must equal the escrow balance.",
  29: "Milestone has already been approved.",
  30: "Milestone status cannot be empty.",
  31: "Platform fee is too high.",
  32: "Flags must be false for this operation.",
  33: "Provided escrow properties do not match the stored escrow.",
  34: "Approver or receiver funds must be positive.",
  35: "Escrow funds have already been released.",
  36: "Contract address is not an instance of this escrow contract.",
  37: "Platform address cannot be changed.",
  38: "Amounts to transfer must be positive.",
  39: "Distributions must equal the escrow balance when resolving a dispute.",
  40: "The dispute resolver cannot open a dispute.",
  41: "Total distribution amount cannot be zero.",
  42: "Signer has insufficient funds to fund the escrow.",
  43: "Milestone to approve does not exist.",
  44: "Escrow must be fully processed before withdrawing remaining funds.",
  45: "Cannot define more than 50 distributions.",
  46: "Milestone to update does not exist.",
};

export function contractErrorMessage(code: number): string | undefined {
  return CONTRACT_ERROR_MESSAGES[code];
}
