import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { StockSnapshotPage } from "./stock-snapshot-page";
import type { StockCode, StockSnapshot } from "@/types/stock";

const SAMSUNG_SNAPSHOT: StockSnapshot = {
  code: "005930" as StockCode,
  name: "삼성전자",
  market: "KOSPI",
  lastPrice: 73500,
  changeAmount: 900,
  changePercent: 1.23,
  candles: [],
  tradingDays: 0,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("StockSnapshotPage", () => {
  it("renders heading, input field, and empty placeholder on first entry", () => {
    render(<StockSnapshotPage />);
    expect(
      screen.getByRole("heading", { name: "Stock Snapshot" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("stock-input")).toBeInTheDocument();
    expect(
      screen.getByText("종목코드 또는 종목명을 입력하고 조회를 눌러주세요"),
    ).toBeInTheDocument();
  });

  it("shows empty input message and does not render stock-card on empty submit", async () => {
    const user = userEvent.setup();
    render(<StockSnapshotPage />);
    await user.click(screen.getByRole("button", { name: "조회" }));
    expect(
      screen.getByText("종목코드 또는 종목명을 입력해주세요"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("stock-card")).not.toBeInTheDocument();
  });

  it("keeps input field in DOM after empty submit (입력 가용성 불변 규칙)", async () => {
    const user = userEvent.setup();
    render(<StockSnapshotPage />);
    await user.click(screen.getByRole("button", { name: "조회" }));
    expect(screen.getByTestId("stock-input")).toBeInTheDocument();
  });

  it("renders snapshot card after submitting code 005930", async () => {
    const user = userEvent.setup();
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify(SAMSUNG_SNAPSHOT), { status: 200 }),
    );
    render(<StockSnapshotPage />);
    await user.type(screen.getByTestId("stock-input"), "005930");
    await user.click(screen.getByRole("button", { name: "조회" }));
    await waitFor(() =>
      expect(screen.getByTestId("stock-card")).toBeInTheDocument(),
    );
    expect(screen.getByText("삼성전자")).toBeInTheDocument();
  });

  it("renders snapshot card after submitting name 삼성전자", async () => {
    const user = userEvent.setup();
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify(SAMSUNG_SNAPSHOT), { status: 200 }),
    );
    render(<StockSnapshotPage />);
    await user.type(screen.getByTestId("stock-input"), "삼성전자");
    await user.click(screen.getByRole("button", { name: "조회" }));
    await waitFor(() =>
      expect(screen.getByTestId("stock-card")).toBeInTheDocument(),
    );
    expect(screen.getByText("005930")).toBeInTheDocument();
  });

  it("renders snapshot card after submitting name with surrounding whitespace", async () => {
    const user = userEvent.setup();
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify(SAMSUNG_SNAPSHOT), { status: 200 }),
    );
    render(<StockSnapshotPage />);
    await user.type(screen.getByTestId("stock-input"), "  삼성전자  ");
    await user.click(screen.getByRole("button", { name: "조회" }));
    await waitFor(() =>
      expect(screen.getByTestId("stock-card")).toBeInTheDocument(),
    );
  });

  it("renders not-found card for unregistered code 999999 and keeps input value", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(global, "fetch");
    render(<StockSnapshotPage />);
    await user.type(screen.getByTestId("stock-input"), "999999");
    await user.click(screen.getByRole("button", { name: "조회" }));
    await waitFor(() =>
      expect(screen.getByTestId("not-found-card")).toBeInTheDocument(),
    );
    expect(screen.queryByTestId("stock-card")).not.toBeInTheDocument();
    expect(screen.queryByTestId("stock-chart")).not.toBeInTheDocument();
    expect(screen.queryByTestId("analysis-section")).not.toBeInTheDocument();
    expect(screen.getByDisplayValue("999999")).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });

  it("renders not-found card for unknown name 존재하지않는종목", async () => {
    const user = userEvent.setup();
    render(<StockSnapshotPage />);
    await user.type(screen.getByTestId("stock-input"), "존재하지않는종목");
    await user.click(screen.getByRole("button", { name: "조회" }));
    await waitFor(() =>
      expect(screen.getByTestId("not-found-card")).toBeInTheDocument(),
    );
  });

  it("renders not-found card for 5-digit number 12345 (no code, no name)", async () => {
    const user = userEvent.setup();
    render(<StockSnapshotPage />);
    await user.type(screen.getByTestId("stock-input"), "12345");
    await user.click(screen.getByRole("button", { name: "조회" }));
    await waitFor(() =>
      expect(screen.getByTestId("not-found-card")).toBeInTheDocument(),
    );
  });

  it("renders fetch-failed card and keeps input available when API responds 502", async () => {
    const user = userEvent.setup();
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response("", { status: 502 }),
    );
    render(<StockSnapshotPage />);
    await user.type(screen.getByTestId("stock-input"), "005930");
    await user.click(screen.getByRole("button", { name: "조회" }));
    await waitFor(() =>
      expect(screen.getByTestId("fetch-failed-card")).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: /다시 시도/ }),
    ).toBeInTheDocument();
    const input = screen.getByTestId("stock-input");
    expect(input).toBeInTheDocument();
    expect(input).not.toBeDisabled();
  });

  it("re-fetches with same code when 다시 시도 is clicked", async () => {
    const user = userEvent.setup();
    const spy = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(new Response("", { status: 502 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(SAMSUNG_SNAPSHOT), { status: 200 }),
      );
    render(<StockSnapshotPage />);
    await user.type(screen.getByTestId("stock-input"), "005930");
    await user.click(screen.getByRole("button", { name: "조회" }));
    await waitFor(() =>
      expect(screen.getByTestId("fetch-failed-card")).toBeInTheDocument(),
    );
    await user.click(screen.getByRole("button", { name: /다시 시도/ }));
    await waitFor(() =>
      expect(screen.getByTestId("stock-card")).toBeInTheDocument(),
    );
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
