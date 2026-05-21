"use client";

import { useState } from "react";
import { SearchIcon } from "lucide-react";

import { StockInput } from "./stock-input";

export function StockSnapshotPage() {
  const [submittedInput, setSubmittedInput] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-2xl p-6">
      <header className="mb-6">
        <h1 className="mb-1 text-2xl font-bold">Stock Snapshot</h1>
        <p className="text-sm text-muted-foreground">
          종목코드 또는 종목명 한 번 입력으로 30일 캔들·이평선·자동 해석을
          카드 한 장에
        </p>
      </header>

      <div className="mb-6">
        <StockInput onSubmit={setSubmittedInput} />
      </div>

      {submittedInput === null && <EmptyPlaceholder />}
    </div>
  );
}

function EmptyPlaceholder() {
  return (
    <div
      data-testid="empty-placeholder"
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground"
    >
      <SearchIcon className="size-6" />
      <p className="text-sm">종목코드 또는 종목명을 입력하고 조회를 눌러주세요</p>
    </div>
  );
}
