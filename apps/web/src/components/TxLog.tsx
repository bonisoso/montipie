import { shortAddress } from "../lib/format";
import { Card, EmptyState, Pill } from "./ui";

export type TxRecord = {
  id: string;
  label: string;
  hash: string;
  status: string;
  at: string;
  explorerUrl: string;
};

export function TxLog({ transactions }: { transactions: TxRecord[] }) {
  return (
    <Card
      title="Activity"
      subtitle="Transactions submitted from this session."
      className="tx-log"
    >
      {transactions.length === 0 ? (
        <EmptyState title="No transactions yet">
          Signed transactions will appear here.
        </EmptyState>
      ) : (
        <ul className="tx-list">
          {transactions.map((transaction) => (
            <li key={transaction.id}>
              <div>
                <strong>{transaction.label}</strong>
                <a
                  href={transaction.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tx-hash"
                >
                  {shortAddress(transaction.hash, 8)}
                </a>
              </div>
              <div className="tx-meta">
                <Pill tone="success">{transaction.status}</Pill>
                <span className="muted">{transaction.at}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
