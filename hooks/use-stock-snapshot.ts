"use client";

import { useCallback, useEffect, useState } from "react";

import { resolveStock } from "@/services/resolve-stock";
import type { StockSnapshot } from "@/types/stock";

export type SnapshotStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; data: StockSnapshot }
  | { kind: "not_found" }
  | { kind: "fetch_failed" };

export interface UseStockSnapshotResult {
  status: SnapshotStatus;
  refetch: () => void;
}

export function useStockSnapshot(
  rawInput: string | null,
): UseStockSnapshotResult {
  const [status, setStatus] = useState<SnapshotStatus>({ kind: "idle" });
  const [trigger, setTrigger] = useState(0);

  useEffect(() => {
    if (rawInput === null) {
      setStatus({ kind: "idle" });
      return;
    }

    const resolved = resolveStock(rawInput);
    if (!resolved.ok) {
      setStatus({
        kind: resolved.reason === "empty" ? "idle" : "not_found",
      });
      return;
    }

    let cancelled = false;
    setStatus({ kind: "loading" });
    (async () => {
      try {
        const response = await fetch(`/api/stock/${resolved.code}`);
        if (cancelled) return;
        if (response.status === 404) {
          setStatus({ kind: "not_found" });
          return;
        }
        if (!response.ok) {
          setStatus({ kind: "fetch_failed" });
          return;
        }
        const data = (await response.json()) as StockSnapshot;
        if (!cancelled) setStatus({ kind: "success", data });
      } catch {
        if (!cancelled) setStatus({ kind: "fetch_failed" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [rawInput, trigger]);

  const refetch = useCallback(() => setTrigger((t) => t + 1), []);

  return { status, refetch };
}
