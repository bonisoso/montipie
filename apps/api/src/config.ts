import "dotenv/config";

export type NetworkName = "testnet" | "mainnet" | "custom";

const PRESETS = {
  testnet: {
    rpcUrl: "https://soroban-testnet.stellar.org",
    networkPassphrase: "Test SDF Network ; September 2015",
    explorerUrl: "https://stellar.expert/explorer/testnet",
  },
  mainnet: {
    rpcUrl: "https://soroban-mainnet.stellar.org",
    networkPassphrase: "Public Global Stellar Network ; September 2015",
    explorerUrl: "https://stellar.expert/explorer/public",
  },
} as const;

const network = (process.env.STELLAR_NETWORK ?? "testnet") as NetworkName;
const preset = network === "mainnet" ? PRESETS.mainnet : PRESETS.testnet;

export const config = {
  port: Number(process.env.PORT ?? 4000),
  host: process.env.HOST ?? "0.0.0.0",
  network,
  rpcUrl: process.env.STELLAR_RPC_URL ?? preset.rpcUrl,
  networkPassphrase: process.env.STELLAR_NETWORK_PASSPHRASE ?? preset.networkPassphrase,
  explorerUrl: process.env.STELLAR_EXPLORER_URL ?? preset.explorerUrl,
  contractId: process.env.ESCROW_CONTRACT_ID ?? "",
  protocolFeeAddress: process.env.PROTOCOL_FEE_ADDRESS ?? "",
  readSource: process.env.READ_SOURCE_ACCOUNT ?? "",
  corsOrigin: process.env.CORS_ORIGIN ?? "*",
};
