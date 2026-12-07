# Stellar Milestone Escrow

A Soroban smart contract for milestone-based escrow payments on Stellar.  
This repository is a personalized, standalone version of a single-release escrow contract, adapted for independent use and customization.

## What this contract does

This contract holds funds in escrow and releases them when agreed milestones are completed.

- **Milestone workflow**: track milestone status, evidence, and approval
- **Role-based control**: separate approver, service provider, platform, release signer, dispute resolver, and receiver roles
- **Dispute handling**: freeze normal release flow and resolve disputes with explicit distributions
- **Fee support**: protocol fee (0.3%) plus configurable platform fee
- **Stellar asset support**: works with Soroban token contracts, including native XLM via its Stellar Asset Contract (SAC)

## Project status

This codebase is set up as a personal project base for:
- learning and extending Soroban escrow logic,
- deploying a custom escrow contract on Stellar Testnet/Mainnet,
- integrating escrow flows into your own app or backend.

If you plan to use this in production, review the contract logic, fees, roles, and authorization rules for your specific use case.

## Repository layout

- `contracts/escrow/` — Soroban escrow smart contract
- `docs/CONTRACT_REFERENCE.md` — contract interface, lifecycle, storage, events, and errors
- `report/evidence-report.md` — sample testnet flow evidence (XLM)

## Quick start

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

You can fund/inspect testnet accounts via [Stellar Expert (Testnet)](https://stellar.expert/explorer/testnet).

## Build and test

Run tests from the repository root:

```bash
cargo test
```

Build the contract (WASM):

```bash
stellar contract build
```

The compiled contract will be under `target/wasm32-unknown-unknown/release/`.

## Deploy (Testnet)

Deploy the built WASM:

```bash
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/escrow.wasm \
  --source alice \
  --network testnet
```

After deployment, invoke contract methods using the Stellar CLI or your application SDK.

## Core contract interface

Main entrypoints (see full reference in [`docs/CONTRACT_REFERENCE.md`](docs/CONTRACT_REFERENCE.md)):

- `deploy_single_release_escrow(...)` — deploy a new escrow contract instance
- `initialize_escrow(escrow_properties)` — initialize escrow state
- `fund_escrow(signer, expected_escrow, amount)` — deposit funds
- `change_milestone_status(...)` — update milestone status/evidence
- `approve_milestone(...)` — approve a milestone
- `release_funds(release_signer, protocol_fee_address)` — release funds when milestones are approved
- `dispute_escrow(signer)` — open a dispute
- `resolve_dispute(dispute_resolver, protocol_fee_address, distributions)` — resolve a dispute
- `withdraw_remaining_funds(...)` — distribute remaining funds after finalization

## Customization ideas

- Adjust fee logic in `contracts/escrow/src/modules/fee/`
- Add or tighten business rules in `contracts/escrow/src/core/validators/`
- Extend escrow data model in `contracts/escrow/src/storage/types.rs`
- Add new events or integrate indexing in `contracts/escrow/src/events/`
- Rename roles/flows to match your product terminology (keep docs and tests in sync)

## Documentation

- [Contract reference](docs/CONTRACT_REFERENCE.md)
- [Contributor notes](CONTRIBUTORS_GUIDELINE.md)
- [Git guidelines](GIT_GUIDELINE.md)

## Maintainer

- [@bonisoso](https://github.com/bonisoso)

## Notes

- This project is derived from an open-source Stellar/Soroban escrow implementation and has been repurposed for personal use.
- Review security, fee destinations, and authorization assumptions before mainnet deployment.
