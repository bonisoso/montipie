import {
  Address,
  BASE_FEE,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  xdr,
  rpc,
} from "@stellar/stellar-sdk";

import type {
  Distribution,
  EscrowDto,
  EscrowState,
  Milestone,
  Roles,
  TxEnvelope,
  TxResult,
} from "@montipie/shared";

import { config } from "./config.js";

export const server = new rpc.Server(config.rpcUrl, {
  allowHttp: config.rpcUrl.startsWith("http://"),
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function requireContractId(): string {
  if (!config.contractId) {
    throw new Error("ESCROW_CONTRACT_ID is not configured");
  }
  return config.contractId;
}

export function addressScVal(address: string): xdr.ScVal {
  return Address.fromString(address).toScVal();
}

function scMap(entries: Array<[string, xdr.ScVal]>): xdr.ScVal {
  // Soroban requires map keys to be sorted by their XDR bytes.
  const sorted = entries
    .map(([key, val]) => ({ key: xdr.ScVal.scvSymbol(key), val }))
    .sort((a, b) => Buffer.compare(a.key.toXDR(), b.key.toXDR()));

  return xdr.ScVal.scvMap(sorted.map((entry) => new xdr.ScMapEntry(entry)));
}

function rolesToScVal(roles: Roles): xdr.ScVal {
  return scMap([
    ["approver", addressScVal(roles.approver)],
    ["service_provider", addressScVal(roles.service_provider)],
    ["platform", addressScVal(roles.platform)],
    ["release_signer", addressScVal(roles.release_signer)],
    ["dispute_resolver", addressScVal(roles.dispute_resolver)],
    ["receiver", addressScVal(roles.receiver)],
  ]);
}

function milestoneToScVal(milestone: Milestone): xdr.ScVal {
  return scMap([
    ["description", nativeToScVal(milestone.description, { type: "string" })],
    ["status", nativeToScVal(milestone.status, { type: "string" })],
    ["evidence", nativeToScVal(milestone.evidence, { type: "string" })],
    ["approved", nativeToScVal(milestone.approved, { type: "bool" })],
  ]);
}

function flagsToScVal(escrow: EscrowDto): xdr.ScVal {
  return scMap([
    ["disputed", nativeToScVal(escrow.flags.disputed, { type: "bool" })],
    ["released", nativeToScVal(escrow.flags.released, { type: "bool" })],
    ["resolved", nativeToScVal(escrow.flags.resolved, { type: "bool" })],
  ]);
}

export function escrowToScVal(escrow: EscrowDto): xdr.ScVal {
  return scMap([
    ["engagement_id", nativeToScVal(escrow.engagement_id, { type: "string" })],
    ["title", nativeToScVal(escrow.title, { type: "string" })],
    ["roles", rolesToScVal(escrow.roles)],
    ["description", nativeToScVal(escrow.description, { type: "string" })],
    ["amount", nativeToScVal(BigInt(escrow.amount), { type: "i128" })],
    ["platform_fee", nativeToScVal(escrow.platform_fee, { type: "u32" })],
    [
      "milestones",
      xdr.ScVal.scvVec(escrow.milestones.map(milestoneToScVal)),
    ],
    ["flags", flagsToScVal(escrow)],
    [
      "trustline",
      scMap([["address", addressScVal(escrow.trustline.address)]]),
    ],
    ["receiver_memo", nativeToScVal(escrow.receiver_memo, { type: "u32" })],
  ]);
}

export function distributionsToScVal(
  distributions: Distribution[],
): xdr.ScVal {
  const entries = distributions
    .map((distribution) => ({
      key: addressScVal(distribution.address),
      val: nativeToScVal(BigInt(distribution.amount), { type: "i128" }),
    }))
    .sort((a, b) => Buffer.compare(a.key.toXDR(), b.key.toXDR()));

  return xdr.ScVal.scvMap(
    entries.map((entry) => new xdr.ScMapEntry(entry)),
  );
}

async function simulateCall<T>(
  contractId: string,
  source: string,
  method: string,
  args: xdr.ScVal[],
): Promise<T> {
  const account = await server.getAccount(source);
  const transaction = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(30)
    .build();

  const simulation = await server.simulateTransaction(transaction);

  if (rpc.Api.isSimulationError(simulation)) {
    throw new Error(simulation.error);
  }
  if (!simulation.result) {
    throw new Error(`Simulation for ${method} returned no result`);
  }

  return scValToNative(simulation.result.retval) as T;
}

export async function simulateEscrow<T>(
  source: string,
  method: string,
  args: xdr.ScVal[] = [],
): Promise<T> {
  return simulateCall<T>(requireContractId(), source, method, args);
}

function normalizeEscrow(raw: unknown): EscrowDto {
  const value = raw as {
    engagement_id: unknown;
    title: unknown;
    roles: Record<string, unknown>;
    description: unknown;
    amount: bigint | number | string;
    platform_fee: number;
    milestones: Array<{
      description: unknown;
      status: unknown;
      evidence: unknown;
      approved: boolean;
    }>;
    flags: { disputed: boolean; released: boolean; resolved: boolean };
    trustline: { address: unknown };
    receiver_memo: number;
  };

  return {
    engagement_id: String(value.engagement_id),
    title: String(value.title),
    roles: {
      approver: String(value.roles.approver),
      service_provider: String(value.roles.service_provider),
      platform: String(value.roles.platform),
      release_signer: String(value.roles.release_signer),
      dispute_resolver: String(value.roles.dispute_resolver),
      receiver: String(value.roles.receiver),
    },
    description: String(value.description),
    amount: BigInt(value.amount).toString(),
    platform_fee: Number(value.platform_fee),
    milestones: value.milestones.map((milestone) => ({
      description: String(milestone.description),
      status: String(milestone.status),
      evidence: String(milestone.evidence),
      approved: Boolean(milestone.approved),
    })),
    flags: {
      disputed: Boolean(value.flags.disputed),
      released: Boolean(value.flags.released),
      resolved: Boolean(value.flags.resolved),
    },
    trustline: { address: String(value.trustline.address) },
    receiver_memo: Number(value.receiver_memo),
  };
}

export async function fetchEscrow(source: string): Promise<EscrowDto> {
  const raw = await simulateEscrow<unknown>(source, "get_escrow");
  return normalizeEscrow(raw);
}

function isNotFoundError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes("EscrowNotFound") ||
    message.includes("Error(Contract, #3)") ||
    message.includes("Contract, #3")
  );
}

export async function getEscrowState(source: string): Promise<EscrowState> {
  const contractId = requireContractId();

  let escrow: EscrowDto;
  try {
    escrow = await fetchEscrow(source);
  } catch (error) {
    if (isNotFoundError(error)) {
      return { initialized: false, contractId };
    }
    throw error;
  }

  const [decimals, balance] = await Promise.all([
    simulateCall<number>(escrow.trustline.address, source, "decimals", []),
    simulateCall<bigint>(escrow.trustline.address, source, "balance", [
      addressScVal(contractId),
    ]),
  ]);

  return {
    initialized: true,
    contractId,
    escrow,
    balance: balance.toString(),
    decimals: Number(decimals),
  };
}

export async function buildTransaction(
  source: string,
  method: string,
  args: xdr.ScVal[],
): Promise<TxEnvelope> {
  const contractId = requireContractId();
  const account = await server.getAccount(source);

  const transaction = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(120)
    .build();

  const prepared = await server.prepareTransaction(transaction);

  return {
    xdr: prepared.toXDR(),
    networkPassphrase: config.networkPassphrase,
    contractId,
  };
}

export async function submitTransaction(signedXdr: string): Promise<TxResult> {
  const transaction = TransactionBuilder.fromXDR(
    signedXdr,
    config.networkPassphrase,
  );

  const sent = await server.sendTransaction(transaction);

  if (sent.status === "ERROR") {
    throw new Error(
      `RPC rejected transaction: ${JSON.stringify(sent.errorResult ?? sent.status)}`,
    );
  }

  const hash = sent.hash;

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const result = await server.getTransaction(hash);

    if (result.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      return { hash, status: "SUCCESS", ledger: result.ledger };
    }

    if (result.status === rpc.Api.GetTransactionStatus.FAILED) {
      throw new Error(`Transaction ${hash} failed`);
    }

    await sleep(1000);
  }

  throw new Error(`Timed out waiting for transaction ${hash}`);
}
