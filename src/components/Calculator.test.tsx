import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Calculator } from "./Calculator";

describe("Calculator", () => {
  it("calculates with precedence using the keypad", async () => {
    const user = userEvent.setup();
    render(<Calculator />);

    await user.click(screen.getByRole("button", { name: "2" }));
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: "3" }));
    await user.click(screen.getByRole("button", { name: "Multiply" }));
    await user.click(screen.getByRole("button", { name: "4" }));
    await user.click(screen.getByRole("button", { name: "Evaluate expression" }));

    expect(screen.getByTestId("display-value")).toHaveTextContent("14");
    expect(screen.getByRole("button", { name: /use calculation 2\+3\*4 equals 14/i })).toBeInTheDocument();
  });

  it("supports keyboard entry and clears a recoverable calculation error", () => {
    render(<Calculator />);
    fireEvent.keyDown(window, { key: "1" });
    fireEvent.keyDown(window, { key: "/" });
    fireEvent.keyDown(window, { key: "0" });
    fireEvent.keyDown(window, { key: "Enter" });

    expect(screen.getByRole("alert")).toHaveTextContent("Cannot divide by zero.");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
    expect(screen.getByTestId("display-value")).toHaveTextContent("0");
  });

  it("switches angle mode and supports memory recall", async () => {
    const user = userEvent.setup();
    render(<Calculator />);

    await user.click(screen.getByRole("button", { name: "1" }));
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(screen.getByRole("button", { name: "2" }));
    await user.click(screen.getByRole("button", { name: "Evaluate expression" }));
    await user.click(screen.getByRole("button", { name: "M+" }));
    await user.click(screen.getByRole("button", { name: "Clear" }));
    await user.click(screen.getByRole("button", { name: "MR" }));
    await user.click(screen.getByRole("button", { name: "Evaluate expression" }));

    expect(screen.getByTestId("display-value")).toHaveTextContent("3");
    await user.click(screen.getByRole("button", { name: /angle mode: deg/i }));
    expect(screen.getByRole("button", { name: /angle mode: rad/i })).toHaveTextContent("RAD");
  });
});
