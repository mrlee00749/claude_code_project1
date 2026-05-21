import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { EMPTY_INPUT_MESSAGE, StockInput } from "./stock-input";

describe("StockInput", () => {
  it("renders input with label and placeholder", () => {
    render(<StockInput onSubmit={vi.fn()} />);
    expect(screen.getByLabelText("종목코드 또는 종목명")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("예: 005930 또는 삼성전자"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "조회" })).toBeInTheDocument();
  });

  it("shows empty message and does not call onSubmit when empty", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<StockInput onSubmit={onSubmit} />);
    await user.click(screen.getByRole("button", { name: "조회" }));
    expect(screen.getByText(EMPTY_INPUT_MESSAGE)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows empty message for whitespace-only input", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<StockInput onSubmit={onSubmit} />);
    await user.type(screen.getByTestId("stock-input"), "   ");
    await user.click(screen.getByRole("button", { name: "조회" }));
    expect(screen.getByText(EMPTY_INPUT_MESSAGE)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("calls onSubmit with raw value for a code", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<StockInput onSubmit={onSubmit} />);
    await user.type(screen.getByTestId("stock-input"), "005930");
    await user.click(screen.getByRole("button", { name: "조회" }));
    expect(onSubmit).toHaveBeenCalledWith("005930");
  });

  it("calls onSubmit with raw value for a name", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<StockInput onSubmit={onSubmit} />);
    await user.type(screen.getByTestId("stock-input"), "삼성전자");
    await user.click(screen.getByRole("button", { name: "조회" }));
    expect(onSubmit).toHaveBeenCalledWith("삼성전자");
  });

  it("passes value with surrounding whitespace as-is to onSubmit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<StockInput onSubmit={onSubmit} />);
    await user.type(screen.getByTestId("stock-input"), "  삼성전자  ");
    await user.click(screen.getByRole("button", { name: "조회" }));
    expect(onSubmit).toHaveBeenCalledWith("  삼성전자  ");
  });

  it("clears empty error once user starts typing", async () => {
    const user = userEvent.setup();
    render(<StockInput onSubmit={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "조회" }));
    expect(screen.getByText(EMPTY_INPUT_MESSAGE)).toBeInTheDocument();
    await user.type(screen.getByTestId("stock-input"), "0");
    expect(screen.queryByText(EMPTY_INPUT_MESSAGE)).not.toBeInTheDocument();
  });

  it("sets aria-invalid on the input when empty error is shown", async () => {
    const user = userEvent.setup();
    render(<StockInput onSubmit={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "조회" }));
    expect(screen.getByTestId("stock-input")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});
