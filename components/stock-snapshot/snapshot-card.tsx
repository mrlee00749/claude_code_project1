"use client";

import { CloudOffIcon, RefreshCwIcon, SearchXIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { StockSnapshot } from "@/types/stock";

export interface SnapshotCardProps {
  data: StockSnapshot;
}

export function SnapshotCard({ data }: SnapshotCardProps) {
  return (
    <Card data-testid="stock-card">
      <CardContent className="p-4">
        <SnapshotIdentity data={data} />
        {/* Chart inserted in Task 3 */}
        {/* Analysis section inserted in Task 4 */}
      </CardContent>
    </Card>
  );
}

function SnapshotIdentity({ data }: { data: StockSnapshot }) {
  const sign = data.changeAmount > 0 ? "+" : "";
  const priceStr = `${formatNumber(data.lastPrice)}원`;
  const amountStr = `${sign}${formatNumber(data.changeAmount)}`;
  const percentStr = `${sign}${data.changePercent.toFixed(2)}%`;
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <div>
        <span className="text-lg font-bold">{data.name}</span>
        <span className="ml-2 text-xs text-muted-foreground">{data.code}</span>
      </div>
      <div className="text-right">
        <div className="text-xl font-bold">{priceStr}</div>
        <div className="text-xs text-muted-foreground">
          {amountStr} ({percentStr})
        </div>
      </div>
    </div>
  );
}

export function NotFoundCard() {
  return (
    <div
      data-testid="not-found-card"
      className="rounded-xl border border-border bg-card p-12 text-center"
    >
      <SearchXIcon className="mx-auto mb-3 size-6 text-muted-foreground" />
      <p className="mb-1 text-sm">해당 종목을 찾을 수 없어요</p>
      <p className="text-xs text-muted-foreground">
        입력한 종목코드 또는 종목명을 확인하고 다시 시도해주세요
      </p>
    </div>
  );
}

export interface FetchFailedCardProps {
  onRetry: () => void;
}

export function FetchFailedCard({ onRetry }: FetchFailedCardProps) {
  return (
    <div
      data-testid="fetch-failed-card"
      className="rounded-xl border border-border bg-card p-12 text-center"
    >
      <CloudOffIcon className="mx-auto mb-3 size-6 text-muted-foreground" />
      <p className="mb-1 text-sm">데이터를 가져올 수 없어요</p>
      <p className="mb-4 text-xs text-muted-foreground">
        잠시 후 다시 시도해주세요
      </p>
      <Button variant="outline" onClick={onRetry}>
        <RefreshCwIcon data-icon="inline-start" />
        다시 시도
      </Button>
    </div>
  );
}

export function LoadingCard() {
  return (
    <div
      data-testid="loading-card"
      className="rounded-xl border border-border bg-card p-12 text-center text-sm text-muted-foreground"
    >
      조회 중…
    </div>
  );
}

function formatNumber(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
