import { Button, Card } from "./ui";

export function ConnectGate({
  connecting,
  onConnect,
}: {
  connecting: boolean;
  onConnect: () => void;
}) {
  return (
    <Card className="hero">
      <div className="hero-copy">
        <span className="eyebrow">Milestone escrow on Stellar</span>
        <h1>
          Ship work.
          <br />
          Get paid on proof.
        </h1>
        <p>
          Montipie holds funds in a Soroban escrow contract and releases them
          when milestones are approved. Connect a Stellar wallet to initialize,
          fund, and manage an escrow.
        </p>
        <div className="hero-actions">
          <Button onClick={onConnect} loading={connecting}>
            Connect wallet
          </Button>
          <a
            className="link-button"
            href="https://developers.stellar.org/docs/build/smart-contracts/overview"
            target="_blank"
            rel="noreferrer"
          >
            Learn about Soroban
          </a>
        </div>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="orb orb-one" />
        <div className="orb orb-two" />
        <div className="hero-card">
          <span className="mini-label">Escrow balance</span>
          <strong>12,500.00</strong>
          <span className="mini-pill">2 of 3 milestones approved</span>
          <div className="mini-bar">
            <span style={{ width: "66%" }} />
          </div>
        </div>
      </div>
    </Card>
  );
}
