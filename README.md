# Montipie

Milestone-based escrow payments on Stellar, powered by a Soroban smart contract,
with a TypeScript API and React web app in the same monorepo.

Montipie holds funds in escrow and releases them when agreed milestones are
completed. The contract is a personalized, standalone single-release escrow
implementation prepared for independent use and customization.

## What it does

- **Milestone workflow** — track milestone status, evidence, and approval
- **Role-based control** — approver, service provider, platform, release signer,
  dispute resolver, and receiver
- **Dispute handling** — freeze the normal release flow and resolve disputes with
  explicit distributions
- **Fees** — 0.3% protocol fee plus a configurable platform fee
- **Stellar assets** — works with Soroban token contracts, including native XLM
  through its Stellar Asset Contract (SAC)
- **Non-custodial app** — the API only builds unsigned transactions; the browser
  wallet signs and the API submits the signed envelope

## Monorepo layout

```
contracts/escrow/        Soroban escrow smart contract (Rust)
apps/api/                Fastify + TypeScript API (builds and submits transactions)
apps/web/                Vite + React + TypeScript web app
packages/shared/         Shared TypeScript types and contract error messages
docs/CONTRACT_REFERENCE.md  Contract interface, lifecycle, storage, events, errors
report/evidence-report.md   Sample testnet flow evidence (XLM)
```

## Web + API quick start

### Prerequisites

- Node.js `^20.19` or `>= 22.12`
- npm `>= 10` (the repo uses npm workspaces)
- A deployed escrow contract and its contract id (see the contract sections
  below)
- A Stellar wallet supported by
  [Stellar Wallets Kit](https://github.com/creit-tech/stellar-wallets-kit)
  (Freighter, xBull, Lobstr, Albedo, Rabet, …)

### 1) Install dependencies

```bash
npm install
```

### 2) Configure the API

```bash
cp apps/api/.env.example apps/api/.env
```

Set at least:

```dotenv
STELLAR_NETWORK=testnet
ESCROW_CONTRACT_ID=C...            # deployed escrow contract
PROTOCOL_FEE_ADDRESS=G...          # receives the 0.3% protocol fee
READ_SOURCE_ACCOUNT=G...           # optional funded account for read simulations
```

`READ_SOURCE_ACCOUNT` is only used when a request does not supply
`?source=G...`. The web app always sends the connected wallet address.

### 3) Run both apps

```bash
npm run dev
```

- Web app: http://localhost:5173
- API: http://localhost:4000

Vite proxies `/api` to the API during development. For a separately deployed
API, set `VITE_API_URL` in `apps/web/.env`:

```bash
cp apps/web/.env.example apps/web/.env
```

### Useful scripts

```bash
npm run dev          # API + web together
npm run dev:api      # API only (tsx watch)
npm run dev:web      # web only (vite)
npm run typecheck    # typecheck both workspaces
npm run build        # build API and web
npm run start:api    # run the built API
npm run preview:web  # preview the built web app
```

## API overview

The API never stores private keys. Transaction endpoints return unsigned XDR;
the client signs it with the user's wallet and posts it back to `/api/tx/submit`.

| Method | Path                          | Purpose                                       |
| ------ | ----------------------------- | --------------------------------------------- |
| GET    | `/api/health`                 | Liveness check                                |
| GET    | `/api/config`                 | Network, RPC, explorer, contract, fee address |
| GET    | `/api/escrow?source=G...`     | Read escrow state + token balance             |
| POST   | `/api/tx/initialize`          | Build `initialize_escrow`                     |
| POST   | `/api/tx/fund`                | Build `fund_escrow`                           |
| POST   | `/api/tx/milestone-status`    | Build `change_milestone_status`               |
| POST   | `/api/tx/milestone-approve`   | Build `approve_milestone`                     |
| POST   | `/api/tx/release`             | Build `release_funds`                         |
| POST   | `/api/tx/dispute`             | Build `dispute_escrow`                        |
| POST   | `/api/tx/resolve-dispute`     | Build `resolve_dispute`                       |
| POST   | `/api/tx/withdraw-remaining`  | Build `withdraw_remaining_funds`              |
| POST   | `/api/tx/update-escrow`       | Build `update_escrow`                         |
| POST   | `/api/tx/submit`              | Submit a signed envelope and wait for result  |

Amounts are integers in the trustline token's base units (stroops for XLM) and
are serialized as decimal strings in JSON.

## Contract quick start

### Prerequisites

- [Rust](https://www.rust-lang.org/tools/install)
- [Stellar CLI](https://developers.stellar.org/docs/tools/developer-tools/cli/stellar-cli)

### 1) Install Rust target

```bash
rustup target add wasm32-unknown-unknown
```

### 2) Install Stellar CLI

```bash
cargo install --locked stellar-cli --features opt
```

Or with Homebrew:

```bash
brew install stellar-cli
```

### 3) Configure Testnet

```bash
stellar network add \
  --global testnet \
  --rpc-url https://soroban-testnet.stellar.org:443 \
  --network-passphrase "Test SDF Network ; September 2015"
```

### 4) Create a local identity

```bash
stellar keys generate --global alice --network testnet
stellar keys address alice
```

You can fund and inspect testnet accounts via
[Stellar Expert (Testnet)](https://stellar.expert/explorer/testnet).

## Build and test the contract

Run tests from the repository root:

```bash
cargo test
```

Build the contract (WASM):

```bash
stellar contract build
```

The compiled contract is written to
`target/wasm32-unknown-unknown/release/montipie.wasm`.

## Deploy (Testnet)

```bash
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/montipie.wasm \
  --source alice \
  --network testnet
```

After deployment, invoke contract methods with the Stellar CLI or through the
Montipie API. Put the resulting contract id in `apps/api/.env` as
`ESCROW_CONTRACT_ID`.

Note: the contract deploys **one escrow instance per contract**. Use
`deploy_single_release_escrow(...)` to create additional instances from an
existing contract.

## Core contract interface

Main entrypoints (see the full reference in
[`docs/CONTRACT_REFERENCE.md`](docs/CONTRACT_REFERENCE.md)):

- `deploy_single_release_escrow(...)` — deploy a new escrow contract instance
- `initialize_escrow(escrow_properties)` — initialize escrow state
- `fund_escrow(signer, expected_escrow, amount)` — deposit funds
- `change_milestone_status(...)` — update milestone status/evidence
- `approve_milestone(...)` — approve a milestone
- `release_funds(release_signer, protocol_fee_address)` — release funds when all
  milestones are approved
- `dispute_escrow(signer)` — open a dispute
- `resolve_dispute(dispute_resolver, protocol_fee_address, distributions)` —
  resolve a dispute
- `withdraw_remaining_funds(...)` — distribute remaining funds after finalization
- `update_escrow(platform, escrow_properties)` — update escrow metadata from the
  platform address

## Customization ideas

- Adjust fee logic in `contracts/escrow/src/modules/fee/`
- Add or tighten business rules in `contracts/escrow/src/core/validators/`
- Extend the escrow data model in `contracts/escrow/src/storage/types.rs`
- Add events or integrate indexing in `contracts/escrow/src/events/`
- Extend API payloads in `apps/api/src/schemas.ts` and
  `packages/shared/src/index.ts`
- Restyle the app in `apps/web/src/styles.css`

## Documentation

- [Contract reference](docs/CONTRACT_REFERENCE.md)
- [Contributor notes](CONTRIBUTORS_GUIDELINE.md)
- [Git guidelines](GIT_GUIDELINE.md)

## Maintainer

- [@bonisoso](https://github.com/bonisoso)

## Notes

- This project is derived from an open-source Stellar/Soroban escrow
  implementation and has been repurposed for personal use.
- Review security, fee destinations, and authorization assumptions before
  mainnet deployment.
