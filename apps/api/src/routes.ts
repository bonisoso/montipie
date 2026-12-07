import type { FastifyInstance, FastifyReply } from "fastify";
import { nativeToScVal, xdr } from "@stellar/stellar-sdk";
import { contractErrorMessage } from "@montipie/shared";

import type { ApiConfig } from "@montipie/shared";

import { config } from "./config.js";
import {
  addressScVal,
  buildTransaction,
  distributionsToScVal,
  escrowToScVal,
  fetchEscrow,
  getEscrowState,
  submitTransaction,
} from "./stellar.js";
import {
  disputeBody,
  fundBody,
  initializeBody,
  milestoneApproveBody,
  milestoneStatusBody,
  parseBody,
  releaseBody,
  resolveBody,
  submitBody,
  updateEscrowBody,
} from "./schemas.js";

function fail(reply: FastifyReply, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const match = message.match(/Error\(Contract, #(\d+)\)/);
  if (match) {
    const friendly = contractErrorMessage(Number(match[1]));
    if (friendly) {
      return reply
        .code(400)
        .send({ error: `${friendly} (contract error #${match[1]})` });
    }
  }
  return reply.code(400).send({ error: message });
}

export async function registerRoutes(app: FastifyInstance) {
  app.get("/api/health", async () => ({ ok: true, service: "montipie-api" }));

  app.get("/api/config", async (): Promise<ApiConfig> => {
    return {
      network: config.network,
      networkPassphrase: config.networkPassphrase,
      rpcUrl: config.rpcUrl,
      explorerUrl: config.explorerUrl,
      contractId: config.contractId,
      protocolFeeAddress: config.protocolFeeAddress,
    };
  });

  app.get("/api/escrow", async (request, reply) => {
    try {
      const query = request.query as { source?: string };
      const source = query.source ?? config.readSource;
      if (!source) {
        return reply
          .code(400)
          .send({ error: "Provide ?source=G... or set READ_SOURCE_ACCOUNT" });
      }
      return await getEscrowState(source);
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post("/api/tx/initialize", async (request, reply) => {
    try {
      const body = parseBody(initializeBody, request.body);
      return await buildTransaction(body.source, "initialize_escrow", [
        escrowToScVal(body.escrow),
      ]);
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post("/api/tx/fund", async (request, reply) => {
    try {
      const body = parseBody(fundBody, request.body);
      const escrow = await fetchEscrow(body.source);
      return await buildTransaction(body.source, "fund_escrow", [
        addressScVal(body.source),
        escrowToScVal(escrow),
        nativeToScVal(BigInt(body.amount), { type: "i128" }),
      ]);
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post("/api/tx/milestone-status", async (request, reply) => {
    try {
      const body = parseBody(milestoneStatusBody, request.body);
      const evidence =
        body.evidence && body.evidence.length > 0
          ? nativeToScVal(body.evidence, { type: "string" })
          : xdr.ScVal.scvVoid();

      return await buildTransaction(body.source, "change_milestone_status", [
        nativeToScVal(body.index, { type: "u32" }),
        nativeToScVal(body.status, { type: "string" }),
        evidence,
        addressScVal(body.source),
      ]);
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post("/api/tx/milestone-approve", async (request, reply) => {
    try {
      const body = parseBody(milestoneApproveBody, request.body);
      return await buildTransaction(body.source, "approve_milestone", [
        nativeToScVal(body.index, { type: "u32" }),
        addressScVal(body.source),
      ]);
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post("/api/tx/release", async (request, reply) => {
    try {
      const body = parseBody(releaseBody, request.body);
      return await buildTransaction(body.source, "release_funds", [
        addressScVal(body.source),
        addressScVal(body.protocolFeeAddress),
      ]);
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post("/api/tx/dispute", async (request, reply) => {
    try {
      const body = parseBody(disputeBody, request.body);
      return await buildTransaction(body.source, "dispute_escrow", [
        addressScVal(body.source),
      ]);
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post("/api/tx/resolve-dispute", async (request, reply) => {
    try {
      const body = parseBody(resolveBody, request.body);
      return await buildTransaction(body.source, "resolve_dispute", [
        addressScVal(body.source),
        addressScVal(body.protocolFeeAddress),
        distributionsToScVal(body.distributions),
      ]);
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post("/api/tx/withdraw-remaining", async (request, reply) => {
    try {
      const body = parseBody(resolveBody, request.body);
      return await buildTransaction(body.source, "withdraw_remaining_funds", [
        addressScVal(body.source),
        addressScVal(body.protocolFeeAddress),
        distributionsToScVal(body.distributions),
      ]);
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post("/api/tx/update-escrow", async (request, reply) => {
    try {
      const body = parseBody(updateEscrowBody, request.body);
      return await buildTransaction(body.source, "update_escrow", [
        addressScVal(body.source),
        escrowToScVal(body.escrow),
      ]);
    } catch (error) {
      return fail(reply, error);
    }
  });

  app.post("/api/tx/submit", async (request, reply) => {
    try {
      const body = parseBody(submitBody, request.body);
      return await submitTransaction(body.xdr);
    } catch (error) {
      return fail(reply, error);
    }
  });
}
