import type { ApiConfig } from "@montipie/shared";

import { AddressBadge, Button, Pill } from "./ui";

export function Header({
  config,
  address,
  connecting,
  refreshing,
  onConnect,
  onDisconnect,
  onRefresh,
}: {
  config: ApiConfig | null;
  address: string | null;
  connecting: boolean;
  refreshing: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  onRefresh: () => void;
}) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <span className="brand-mark">M</span>
          <div>
            <strong>Montipie</strong>
            <span className="brand-sub">Stellar escrow</span>
          </div>
        </div>

        <div className="topbar-actions">
          <Pill tone={config?.network === "mainnet" ? "success" : "info"}>
            {(config?.network ?? "testnet").toUpperCase()}
          </Pill>

          {address ? (
            <>
              <Button
                variant="ghost"
                onClick={onRefresh}
                loading={refreshing}
                title="Refresh escrow state"
              >
                Refresh
              </Button>
              <AddressBadge
                value={address}
                href={
                  config ? `${config.explorerUrl}/account/${address}` : undefined
                }
              />
              <Button variant="subtle" onClick={onDisconnect}>
                Disconnect
              </Button>
            </>
          ) : (
            <Button onClick={onConnect} loading={connecting}>
              Connect wallet
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
