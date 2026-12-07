import {
  Networks,
  StellarWalletsKit,
} from "@creit.tech/stellar-wallets-kit";
import { defaultModules } from "@creit.tech/stellar-wallets-kit/modules/utils";

let initialized = false;

function ensureInitialized() {
  if (initialized) {
    return;
  }

  StellarWalletsKit.init({
    modules: defaultModules(),
    network: Networks.TESTNET,
  });

  initialized = true;
}

function networkFor(passphrase: string) {
  return passphrase === Networks.PUBLIC ? Networks.PUBLIC : Networks.TESTNET;
}

export async function connectWallet(networkPassphrase: string) {
  ensureInitialized();
  StellarWalletsKit.setNetwork(networkFor(networkPassphrase));

  const { address } = await StellarWalletsKit.authModal();
  return address;
}

export async function restoreWallet() {
  try {
    ensureInitialized();
    const { address } = await StellarWalletsKit.getAddress();
    return address || null;
  } catch {
    return null;
  }
}

export async function signTransaction(
  xdr: string,
  address: string,
  networkPassphrase: string,
) {
  ensureInitialized();
  StellarWalletsKit.setNetwork(networkFor(networkPassphrase));

  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    address,
    networkPassphrase,
  });

  return signedTxXdr;
}

export async function disconnectWallet() {
  ensureInitialized();
  await StellarWalletsKit.disconnect();
}
