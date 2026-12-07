import type { Flags } from "@montipie/shared";

export function shortAddress(value: string, chars = 5) {
  if (!value) {
    return "";
  }
  if (value.length <= chars * 2 + 1) {
    return value;
  }
  return `${value.slice(0, chars)}…${value.slice(-chars)}`;
}

export function formatAmount(
  raw: string | undefined | null,
  decimals = 7,
): string {
  if (raw === undefined || raw === null || raw === "") {
    return "—";
  }

  try {
    const value = BigInt(raw);
    const negative = value < 0n;
    const absolute = negative ? -value : value;
    const base = 10n ** BigInt(decimals);
    const whole = absolute / base;
    const fraction = (absolute % base)
      .toString()
      .padStart(decimals, "0")
      .replace(/0+$/, "");

    return `${negative ? "-" : ""}${whole.toString()}${
      fraction ? `.${fraction}` : ""
    }`;
  } catch {
    return raw;
  }
}

export function bpsToPercent(bps: number) {
  const percent = bps / 100;
  return `${Number.isInteger(percent) ? percent : percent.toFixed(2)}%`;
}

export function escrowStatus(flags: Flags) {
  if (flags.released) {
    return { label: "Released", tone: "success" as const };
  }
  if (flags.resolved) {
    return { label: "Resolved", tone: "info" as const };
  }
  if (flags.disputed) {
    return { label: "Disputed", tone: "danger" as const };
  }
  return { label: "Active", tone: "neutral" as const };
}
