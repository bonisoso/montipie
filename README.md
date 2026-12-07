# Montipie

**Milestone-based escrow payments on Stellar.** Montipie combines a Soroban
single-release escrow contract with a TypeScript API and a React web app, so
teams can fund work up front and release payment as milestones are approved.

[![Stellar](https://img.shields.io/badge/Stellar-Testnet-7D00FF?logo=stellar&logoColor=white)](https://stellar.org)
[![Soroban](https://img.shields.io/badge/Soroban-smart%20contracts-2DD4BF)](https://developers.stellar.org/docs/build/smart-contracts/overview)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Fastify](https://img.shields.io/badge/Fastify-5-000000?logo=fastify&logoColor=white)](https://fastify.dev/)

> **Project status:** MVP, tested against Stellar Testnet. Review the security,
> fee, and authorization notes before deploying to Mainnet.

## Contents

- [Overview](#overview)
- [User interface](#user-interface)
- [Architecture](#architecture)
- [Repository layout](#repository-layout)
- [Quick start: web app and API](#quick-start-web-app-and-api)
- [API reference](#api-reference)
- [Contract quick start](#contract-quick-start)
- [Contract interface](#contract-interface)
- [Lifecycle](#lifecycle)
- [Security and limitations](#security-and-limitations)
- [Contributing](#contributing)
- [Acknowledgements](#acknowledgements)
- [Licensing](#licensing)

## Overview

Montipie is an independent, rebranded derivative of the
[Trustless Work Stellar escrow contract](https://github.com/Trustless-Work/trustlesswork-smart-contract-stellar).
The original single-release contract has been rebranded, its public identifiers
were renamed, and this repository adds a complete application layer: a Fastify
API that prepares and submits Soroban transactions, and a React app that lets
users connect a wallet and manage an escrow end to end.

The application is non-custodial. The API never receives private keys: it builds
unsigned transactions, the browser wallet signs them, and the API submits the
signed envelope to the network.

### Highlights

- **Milestone escrow** — track descriptions, status, evidence, and approval
- **Role-based permissions** — approver, service provider, platform, release
  signer, dispute resolver, and receiver
- **Dispute resolution** — freeze normal release and distribute funds explicitly
- **Transparent fees** — 0.3% protocol fee plus a configurable platform fee
- **Stellar assets** — native XLM through its Stellar Asset Contract (SAC), or
  any compatible Soroban token
- **Wallet-first UI** — Stellar Wallets Kit integration for Freighter/Varial,
  xBull, Lobstr, Albedo, Rabet, and other supported wallets

## User interface

Screenshots below are captured from the Montipie web app using demo escrow data.

### Connect your wallet

![Montipie landing page](docs/assets/ui-landing.webp)

A wallet-first landing page introduces the flow and connects supported Stellar
wallets.

### Manage an escrow

![Montipie escrow dashboard](docs/assets/ui-dashboard.webp)

The dashboard shows escrow status, contract balance, platform fee, roles,
milestone progress, funding and release controls, dispute actions, and recent
transaction activity.

### Initialize a new escrow

![Montipie initialize escrow form](docs/assets/ui-initialize.webp)

When the configured contract has no escrow yet, the app walks through creating
one: engagement details, amount, fee, token contract, roles, and milestones.

<details>
<summary>View the full dashboard</summary>

![Full Montipie dashboard](docs/assets/ui-dashboard-full.webp)

</details>

## Architecture

```mermaid
flowchart LR
  Wallet["Stellar wallet"] -->|"signs XDR"| Web["React web app"]
  Web -->|"REST / JSON"| API["Fastify API"]
  API -->|"simulate, prepare, submit"| RPC["Soroban RPC"]
  RPC --> Escrow["Montipie escrow contract"]
  Escrow --> Token["Stellar asset contract"]
```

### Transaction flow

1. The web app asks the API to build a contract call.
2. The API simulates the call through Soroban RPC, prepares the footprint and
   authorization entries, and returns unsigned XDR.
3. The user signs the XDR in their wallet.
4. The web app posts the signed envelope back to the API.
5. The API submits it to the network and polls until the transaction succeeds or
   fails.

Read-only calls such as `get_escrow`, token `decimals`, and token `balance` are
simulated directly by the API and require a funded source account.

## Repository layout

```text
contracts/escrow/            Soroban escrow smart contract (Rust)
apps/api/                    Fastify + TypeScript API
apps/web/                    Vite + React + TypeScript web app
packages/shared/             Shared API types and contract error messages
docs/CONTRACT_REFERENCE.md   Contract interface, lifecycle, storage, events, errors
docs/assets/                 README screenshots
report/evidence-report.md    Sample Testnet flow evidence (XLM)
```

## Quick start: web app and API

### Prerequisites

- Node.js `^20.19` or `>= 22.12`
- npm `>= 10` (the repository uses npm workspaces)
- A deployed escrow contract and its contract id
- A wallet supported by
  [Stellar Wallets Kit](https://github.com/creit-tech/stellar-wallets-kit)

### 1) Install dependencies

```bash
npm install
```

### 2) Configure the API

```bash
cp apps/api/.env.example apps/api/.env
```

At minimum, set:

```dotenv
STELLAR_NETWORK=testnet
ESCROW_CONTRACT_ID=C...            # deployed escrow contract
PROTOCOL_FEE_ADDRESS=G...          # receives the 0.3% protocol fee
```

`READ_SOURCE_ACCOUNT` is optional and is only used when `/api/escrow` is called
without a `?source=G...` query parameter. The web app always sends the connected
wallet address.

### 3) Start both apps

```bash
npm run dev
```

- Web app: <http://localhost:5173>
- API: <http://localhost:4000>

Vite proxies `/api` to the API during development.

### 4) Point the web app at a remote API (optional)

```bash
cp apps/web/.env.example apps/web/.env
# VITE_API_URL=https://api.example.com
```

### Development scripts

| Command              | Description                          |
| -------------------- | ------------------------------------ |
| `npm run dev`        | Run API and web app together         |
| `npm run dev:api`    | Run the API with `tsx watch`         |
| `npm run dev:web`    | Run the Vite dev server              |
| `npm run typecheck`  | Typecheck both workspaces            |
| `npm run build`      | Build the API and web app            |
| `npm run start:api`  | Run the built API                    |
| `npm run preview:web`| Preview the built web app            |
| `npm run contract:test`  | Run contract tests with Cargo    |
| `npm run contract:build` | Build the contract with Stellar CLI |

### API environment variables

| Variable                     | Default                              | Description                                      |
| ---------------------------- | ------------------------------------ | ------------------------------------------------ |
| `PORT`                       | `4000`                               | API port                                         |
| `HOST`                       | `0.0.0.0`                            | API bind host                                    |
| `CORS_ORIGIN`                | `*`                                  | Allowed origin(s), comma-separated               |
| `STELLAR_NETWORK`            | `testnet`                            | `testnet`, `mainnet`, or `custom`                |
| `STELLAR_RPC_URL`            | network preset                       | Soroban RPC endpoint                             |
| `STELLAR_NETWORK_PASSPHRASE` | network preset                       | Stellar network passphrase                       |
| `STELLAR_EXPLORER_URL`       | network preset                       | Explorer base URL used by the UI                 |
| `ESCROW_CONTRACT_ID`         | —                                    | Deployed escrow contract id (`C...`)             |
| `PROTOCOL_FEE_ADDRESS`       | —                                    | Address that receives the protocol fee           |
| `READ_SOURCE_ACCOUNT`        | —                                    | Funded account used for read-only simulations    |

## API reference

The API returns unsigned transaction envelopes. It does not store or manage
private keys.

| Method | Path                         | Purpose                                       |
| ------ | ---------------------------- | --------------------------------------------- |
| GET    | `/api/health`                | Liveness check                                |
| GET    | `/api/config`                | Network, RPC, explorer, contract, fee address |
| GET    | `/api/escrow?source=G...`    | Read escrow state and token balance           |
| POST   | `/api/tx/initialize`         | Build `initialize_escrow`                     |
| POST   | `/api/tx/fund`               | Build `fund_escrow`                           |
| POST   | `/api/tx/milestone-status`   | Build `change_milestone_status`               |
| POST   | `/api/tx/milestone-approve`  | Build `approve_milestone`                     |
| POST   | `/api/tx/release`            | Build `release_funds`                         |
| POST   | `/api/tx/dispute`            | Build `dispute_escrow`                        |
| POST   | `/api/tx/resolve-dispute`    | Build `resolve_dispute`                       |
| POST   | `/api/tx/withdraw-remaining` | Build `withdraw_remaining_funds`              |
| POST   | `/api/tx/update-escrow`      | Build `update_escrow`                         |
| POST   | `/api/tx/submit`             | Submit a signed envelope and wait for result  |

Amounts are integers in the token's base units (stroops for XLM) and are
serialized as decimal strings in JSON. Contract errors are mapped to readable
messages, for example:

```json
{ "error": "Escrow funds have already been released. (contract error #35)" }
```

## Contract quick start

### Prerequisites

- [Rust](https://www.rust-lang.org/tools/install)
- [Stellar CLI](https://developers.stellar.org/docs/tools/developer-tools/cli/stellar-cli)

### Install the Rust target and Stellar CLI

```bash
rustup target add wasm32-unknown-unknown
cargo install --locked stellar-cli --features opt
```

### Configure Testnet

```bash
stellar network add \
  --global testnet \
  --rpc-url https://soroban-testnet.stellar.org:443 \
  --network-passphrase "Test SDF Network ; September 2015"
```

Create and fund a local identity:

```bash
stellar keys generate --global alice --network testnet
stellar keys address alice
```

Testnet accounts can be funded and inspected via
[Stellar Expert (Testnet)](https://stellar.expert/explorer/testnet).

### Build and test

```bash
cargo test
stellar contract build
```

The compiled contract is written to
`target/wasm32-unknown-unknown/release/montipie.wasm`.

### Deploy

```bash
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/montipie.wasm \
  --source alice \
  --network testnet
```

Put the resulting contract id in `apps/api/.env` as `ESCROW_CONTRACT_ID`.

> The contract deploys **one escrow instance per contract**. Create additional
> escrows with `deploy_single_release_escrow(...)` from an existing contract
> instance.

## Contract interface

| Entrypoint | Purpose |
| --- | --- |
| `deploy_single_release_escrow(...)` | Deploy a new escrow contract instance |
| `initialize_escrow(escrow_properties)` | Initialize escrow state |
| `fund_escrow(signer, expected_escrow, amount)` | Deposit funds |
| `change_milestone_status(...)` | Update milestone status and evidence |
| `approve_milestone(...)` | Approve a milestone |
| `release_funds(release_signer, protocol_fee_address)` | Release funds when all milestones are approved |
| `dispute_escrow(signer)` | Open a dispute |
| `resolve_dispute(dispute_resolver, protocol_fee_address, distributions)` | Resolve a dispute |
| `withdraw_remaining_funds(...)` | Distribute remaining funds after finalization |
| `update_escrow(platform, escrow_properties)` | Update escrow metadata from the platform address |

See [`docs/CONTRACT_REFERENCE.md`](docs/CONTRACT_REFERENCE.md) for the full
interface, lifecycle, storage keys, events, and error codes.

## Lifecycle

1. **Deploy** a contract instance.
2. **Initialize** escrow properties, roles, token, amount, and milestones.
3. **Fund** the contract with the trustline token.
4. **Update and approve** milestones as work progresses.
5. **Release** funds after every milestone is approved, or **dispute** the
   escrow and let the dispute resolver distribute funds.

Fees are deducted on release and on dispute resolution: 30 BPS (0.3%) protocol
fee plus the platform fee configured in the escrow.

## Security and limitations

- The API is unauthenticated by design for local development. Put it behind an
  API gateway, rate limits, and authentication before exposing it publicly.
- The API never holds private keys; transaction signing always happens in the
  user's wallet.
- The API trusts its configured `ESCROW_CONTRACT_ID`. Verify contract ids,
  token addresses, and fee addresses before deploying.
- One escrow exists per deployed contract. Multi-escrow support requires a
  factory or a different contract design.
- Amounts are handled in base units. The UI formats them using the token's
  `decimals` value.
- This is an MVP. Audit the contract and the deployment configuration before
  handling real funds.

## Contributing

Contributions are welcome. Read
[`CONTRIBUTORS_GUIDELINE.md`](CONTRIBUTORS_GUIDELINE.md) and
[`GIT_GUIDELINE.md`](GIT_GUIDELINE.md) before opening a pull request.

## Acknowledgements

Montipie is built on the work of the
[Trustless Work](https://github.com/Trustless-Work/trustlesswork-smart-contract-stellar)
team and its contributors. The original
[`trustlesswork-smart-contract-stellar`](https://github.com/Trustless-Work/trustlesswork-smart-contract-stellar)
repository provides permissionless escrow infrastructure for Stellar using
Soroban smart contracts.

This repository is an independent derivative. The contract was rebranded, its
public entrypoints and identifiers were renamed, and the API, web app, shared
types, and documentation were added for Montipie. Montipie is not affiliated
with or endorsed by Trustless Work.

Thank you to the upstream maintainers and contributors whose work made this
project possible.

## Licensing

This repository does not currently include a license file, and the upstream
repository did not declare a license at the time of writing. Review the upstream
project's terms before redistributing or using this code commercially.

## Maintainer

- [@bonisoso](https://github.com/bonisoso)
