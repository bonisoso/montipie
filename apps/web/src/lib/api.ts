import type {
  ApiConfig,
  EscrowState,
  TxEnvelope,
  TxResult,
} from "@montipie/shared";

const BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error ?? `Request failed (${response.status})`);
  }

  return data as T;
}

export const api = {
  config: () => request<ApiConfig>("/api/config"),
  escrow: (source: string) =>
    request<EscrowState>(`/api/escrow?source=${encodeURIComponent(source)}`),
  build: <T>(action: string, body: T) =>
    request<TxEnvelope>(`/api/tx/${action}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  submit: (xdr: string) =>
    request<TxResult>("/api/tx/submit", {
      method: "POST",
      body: JSON.stringify({ xdr }),
    }),
};
