import { useCallback, useEffect, useState } from "react";

import type {
  ApiConfig,
  Distribution,
  EscrowDto,
  EscrowState,
} from "@montipie/shared";

import { api } from "./lib/api";
import {
  connectWallet,
  disconnectWallet,
  restoreWallet,
  signTransaction,
} from "./lib/wallet";
import { Alert, Button, Card, Spinner } from "./components/ui";
import { ConnectGate } from "./components/ConnectGate";
import { DisputePanel } from "./components/DisputePanel";
import { EscrowOverview } from "./components/EscrowOverview";
import { FundsPanel } from "./components/FundsPanel";
import { Header } from "./components/Header";
import { InitializeForm } from "./components/InitializeForm";
import { MilestonesPanel } from "./components/MilestonesPanel";
import { TxLog } from "./components/TxLog";
import type { TxRecord } from "./components/TxLog";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export default function App() {
  const [config, setConfig] = useState<ApiConfig | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [state, setState] = useState<EscrowState | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [loadingEscrow, setLoadingEscrow] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<TxRecord[]>([]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const loadedConfig = await api.config();
        if (cancelled) {
          return;
        }
        setConfig(loadedConfig);

        const restored = await restoreWallet();
        if (!cancelled && restored) {
          setAddress(restored);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(errorMessage(loadError));
        }
      } finally {
        if (!cancelled) {
          setLoadingConfig(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!address) {
      return;
    }

    setLoadingEscrow(true);
    try {
      const nextState = await api.escrow(address);
      setState(nextState);
      setError(null);
    } catch (refreshError) {
      setError(errorMessage(refreshError));
    } finally {
      setLoadingEscrow(false);
    }
  }, [address]);

  useEffect(() => {
    if (address) {
      void refresh();
    }
  }, [address, refresh]);

  const handleConnect = async () => {
    if (!config) {
      return;
    }

    setConnecting(true);
    setError(null);
    try {
      const connected = await connectWallet(config.networkPassphrase);
      setAddress(connected);
      setState(null);
    } catch (connectError) {
      setError(errorMessage(connectError));
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnectWallet();
    } catch {
      // Ignore disconnect errors; clear local state regardless.
    }
    setAddress(null);
    setState(null);
    setTransactions([]);
  };

  const runTransaction = useCallback(
    async (label: string, action: string, body: Record<string, unknown>) => {
      if (!address || !config) {
        return;
      }

      setBusy(label);
      setError(null);

      try {
        const envelope = await api.build(action, {
          source: address,
          ...body,
        });
        const signedXdr = await signTransaction(
          envelope.xdr,
          address,
          config.networkPassphrase,
        );
        const result = await api.submit(signedXdr);

        setTransactions((previous) => [
          {
            id: crypto.randomUUID(),
            label,
            hash: result.hash,
            status: result.status,
            at: new Date().toLocaleTimeString(),
            explorerUrl: `${config.explorerUrl}/tx/${result.hash}`,
          },
          ...previous,
        ]);

        await refresh();
      } catch (transactionError) {
        setError(errorMessage(transactionError));
      } finally {
        setBusy(null);
      }
    },
    [address, config, refresh],
  );

  const handleInitialize = async (escrow: EscrowDto) => {
    await runTransaction("Initialize escrow", "initialize", { escrow });
  };

  const handleFund = async (amount: string) => {
    await runTransaction("Fund escrow", "fund", { amount });
  };

  const handleRelease = async (protocolFeeAddress: string) => {
    await runTransaction("Release funds", "release", { protocolFeeAddress });
  };

  const handleChangeStatus = async (
    index: number,
    status: string,
    evidence: string,
  ) => {
    await runTransaction(`Milestone ${index + 1} status`, "milestone-status", {
      index,
      status,
      evidence,
    });
  };

  const handleApprove = async (index: number) => {
    await runTransaction(`Approve milestone ${index + 1}`, "milestone-approve", {
      index,
    });
  };

  const handleDispute = async () => {
    await runTransaction("Open dispute", "dispute", {});
  };

  const handleResolve = async (
    distributions: Distribution[],
    protocolFeeAddress: string,
  ) => {
    await runTransaction("Resolve dispute", "resolve-dispute", {
      distributions,
      protocolFeeAddress,
    });
  };

  const handleWithdraw = async (
    distributions: Distribution[],
    protocolFeeAddress: string,
  ) => {
    await runTransaction("Withdraw remaining", "withdraw-remaining", {
      distributions,
      protocolFeeAddress,
    });
  };

  return (
    <div className="app">
      <Header
        config={config}
        address={address}
        connecting={connecting}
        refreshing={loadingEscrow}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
        onRefresh={refresh}
      />

      <main className="container">
        {error ? <Alert tone="error">{error}</Alert> : null}

        {config && !config.contractId ? (
          <Alert tone="info">
            <strong>Contract not configured.</strong> Set{" "}
            <code>ESCROW_CONTRACT_ID</code> in <code>apps/api/.env</code> and
            restart the API.
          </Alert>
        ) : null}

        {loadingConfig ? (
          <Card className="loading-card">
            <Spinner />
            <span className="muted">Loading Montipie configuration…</span>
          </Card>
        ) : !config ? (
          <Alert tone="error">
            Could not load API configuration. Check that the API is running.
          </Alert>
        ) : !address ? (
          <ConnectGate connecting={connecting} onConnect={handleConnect} />
        ) : loadingEscrow && !state ? (
          <Card className="loading-card">
            <Spinner />
            <span className="muted">Reading escrow state…</span>
          </Card>
        ) : state?.initialized && state.escrow ? (
          <div className="dashboard">
            <EscrowOverview config={config} address={address} state={state} />
            <div className="dashboard-grid">
              <MilestonesPanel
                escrow={state.escrow}
                address={address}
                busy={busy}
                onChangeStatus={handleChangeStatus}
                onApprove={handleApprove}
              />
              <div className="stack">
                <FundsPanel
                  config={config}
                  escrow={state.escrow}
                  address={address}
                  state={state}
                  busy={busy}
                  onFund={handleFund}
                  onRelease={handleRelease}
                />
                <DisputePanel
                  config={config}
                  escrow={state.escrow}
                  address={address}
                  state={state}
                  busy={busy}
                  onDispute={handleDispute}
                  onResolve={handleResolve}
                  onWithdraw={handleWithdraw}
                />
              </div>
            </div>
          </div>
        ) : state ? (
          <InitializeForm
            contractId={state.contractId || config.contractId}
            network={config.network}
            busy={busy !== null}
            onSubmit={handleInitialize}
          />
        ) : (
          <Card className="loading-card">
            <span className="muted">
              Could not read escrow state. Check the API logs.
            </span>
            <Button variant="subtle" onClick={() => void refresh()}>
              Retry
            </Button>
          </Card>
        )}

        <TxLog transactions={transactions} />
      </main>

      <footer className="footer">
        <span>Montipie · Soroban escrow on Stellar</span>
        {config ? (
          <a href={config.explorerUrl} target="_blank" rel="noreferrer">
            Explorer
          </a>
        ) : null}
      </footer>
    </div>
  );
}
