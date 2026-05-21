import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  FetchFailedCard,
  LoadingCard,
  NotFoundCard,
  SnapshotCard,
} from "./snapshot-card";
import type { StockCode, StockSnapshot } from "@/types/stock";

const SAMSUNG: StockSnapshot = {
  code: "005930" as StockCode,
  name: "삼성전자",
  market: "KOSPI",
  lastPrice: 73500,
  changeAmount: 900,
  changePercent: 1.23,
  candles: [],
  tradingDays: 0,
};

describe("SnapshotCard", () => {
  it("renders name, code, formatted price and positive change", () => {
    render(<SnapshotCard data={SAMSUNG} />);
    expect(screen.getByText("삼성전자")).toBeInTheDocument();
    expect(screen.getByText("005930")).toBeInTheDocument();
    expect(screen.getByText("73,500원")).toBeInTheDocument();
    expect(screen.getByText(/\+900 \(\+1\.23%\)/)).toBeInTheDocument();
  });

  it("renders negative change without explicit plus sign", () => {
    render(
      <SnapshotCard
        data={{ ...SAMSUNG, changeAmount: -500, changePercent: -0.68 }}
      />,
    );
    expect(screen.getByText(/-500 \(-0\.68%\)/)).toBeInTheDocument();
  });

  it("exposes stock-card testid", () => {
    render(<SnapshotCard data={SAMSUNG} />);
    expect(screen.getByTestId("stock-card")).toBeInTheDocument();
  });
});

describe("NotFoundCard", () => {
  it("renders not-found message and helper text", () => {
    render(<NotFoundCard />);
    expect(screen.getByText("해당 종목을 찾을 수 없어요")).toBeInTheDocument();
    expect(
      screen.getByText("입력한 종목코드 또는 종목명을 확인하고 다시 시도해주세요"),
    ).toBeInTheDocument();
  });
});

describe("FetchFailedCard", () => {
  it("renders fetch-failed message and retry button", () => {
    render(<FetchFailedCard onRetry={vi.fn()} />);
    expect(screen.getByText("데이터를 가져올 수 없어요")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /다시 시도/ }),
    ).toBeInTheDocument();
  });

  it("calls onRetry when retry button is clicked", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<FetchFailedCard onRetry={onRetry} />);
    await user.click(screen.getByRole("button", { name: /다시 시도/ }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe("LoadingCard", () => {
  it("renders loading text", () => {
    render(<LoadingCard />);
    expect(screen.getByTestId("loading-card")).toBeInTheDocument();
  });
});
