import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { StockSnapshotPage } from "./stock-snapshot-page";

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

  it("keeps input field in DOM after empty submission (입력 가용성 불변 규칙)", async () => {
    const user = userEvent.setup();
    render(<StockSnapshotPage />);
    await user.click(screen.getByRole("button", { name: "조회" }));
    expect(screen.getByTestId("stock-input")).toBeInTheDocument();
  });
});
