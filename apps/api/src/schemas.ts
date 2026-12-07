import { z } from "zod";

const accountAddress = z
  .string()
  .regex(/^G[A-Z2-7]{55}$/, "Expected a Stellar account address (G...)");

const stellarAddress = z
  .string()
  .regex(/^[GC][A-Z2-7]{55}$/, "Expected a Stellar address (G... or C...)");

const amountString = z
  .string()
  .regex(/^\d+$/, "Expected an integer string (base units)")
  .refine((value) => BigInt(value) > 0n, "Amount must be greater than zero");

const milestoneSchema = z.object({
  description: z.string().min(1, "Description is required"),
  status: z.string(),
  evidence: z.string(),
  approved: z.boolean().default(false),
});

const rolesSchema = z.object({
  approver: stellarAddress,
  service_provider: stellarAddress,
  platform: stellarAddress,
  release_signer: stellarAddress,
  dispute_resolver: stellarAddress,
  receiver: stellarAddress,
});

export const escrowSchema = z.object({
  engagement_id: z.string().min(1, "Engagement id is required"),
  title: z.string().min(1, "Title is required"),
  roles: rolesSchema,
  description: z.string(),
  amount: amountString,
  platform_fee: z.number().int().min(0).max(9900),
  milestones: z.array(milestoneSchema).min(1).max(50),
  flags: z
    .object({
      disputed: z.boolean(),
      released: z.boolean(),
      resolved: z.boolean(),
    })
    .default({ disputed: false, released: false, resolved: false }),
  trustline: z.object({ address: stellarAddress }),
  receiver_memo: z.number().int().min(0).max(4294967295),
});

export const distributionSchema = z.object({
  address: stellarAddress,
  amount: amountString,
});

export const initializeBody = z.object({
  source: accountAddress,
  escrow: escrowSchema,
});

export const fundBody = z.object({
  source: accountAddress,
  amount: amountString,
});

export const milestoneStatusBody = z.object({
  source: accountAddress,
  index: z.number().int().min(0),
  status: z.string().min(1, "Status is required"),
  evidence: z.string().optional(),
});

export const milestoneApproveBody = z.object({
  source: accountAddress,
  index: z.number().int().min(0),
});

export const releaseBody = z.object({
  source: accountAddress,
  protocolFeeAddress: stellarAddress,
});

export const disputeBody = z.object({
  source: accountAddress,
});

export const resolveBody = z.object({
  source: accountAddress,
  protocolFeeAddress: stellarAddress,
  distributions: z.array(distributionSchema).min(1).max(50),
});

export const updateEscrowBody = z.object({
  source: accountAddress,
  escrow: escrowSchema,
});

export const submitBody = z.object({
  xdr: z.string().min(1, "Signed XDR is required"),
});

export function parseBody<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
      .join("; ");
    throw new Error(message);
  }
  return result.data;
}
