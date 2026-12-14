import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Calculator } from "./Calculator";

describe("Calculator", () => {
  it("applies the selected color theme and exposes the active choice accessibly", async () => {
    const user = userEvent.setup();
    render(<Calculator />);

    const calculator = screen.getByRole("region", { name: "Scientific calculator" });
    const lime = screen.getByRole("button", { name: "Lime calculator color" });
    const ocean = screen.getByRole("button", { name: "Ocean calculator color" });

    expect(calculator).toHaveAttribute("data-color", "lime");
    expect(lime).toHaveAttribute("aria-pressed", "true");
    expect(ocean).toHaveAttribute("aria-pressed", "false");

    await user.click(ocean);

    expect(calculator).toHaveAttribute("data-color", "ocean");
    expect(lime).toHaveAttribute("aria-pressed", "false");
    expect(ocean).toHaveAttribute("aria-pressed", "true");
  });

  it("lets users customize calculator and button colors and reset them", async () => {
    const user = userEvent.setup();
    render(<Calculator />);

    await user.click(screen.getByText("Customize colors"));

    const calculator = screen.getByRole("region", { name: "Scientific calculator" });
    const calculatorBackground = screen.getByLabelText("Calculator background");
    const buttonBackground = screen.getByLabelText("Button background");
    const buttonText = screen.getByLabelText("Button text");

    fireEvent.change(calculatorBackground, { target: { value: "#123456" } });
    fireEvent.change(buttonBackground, { target: { value: "#234567" } });
    fireEvent.change(buttonText, { target: { value: "#fefefe" } });

    expect(calculator.style.getPropertyValue("--calculator-background")).toBe("#123456");
    expect(calculator.style.getPropertyValue("--button-background")).toBe("#234567");
    expect(calculator.style.getPropertyValue("--button-foreground")).toBe("#fefefe");

    await user.click(screen.getByRole("button", { name: "Reset colors" }));

    expect(calculator.style.getPropertyValue("--calculator-background")).toBe("#1c2333");
    expect(calculator.style.getPropertyValue("--button-background")).toBe("#202738");
    expect(calculator.style.getPropertyValue("--button-foreground")).toBe("#edf0f7");
  });

  it("tilts toward the pointer and returns to neutral when the pointer leaves", () => {
    render(<Calculator />);

    const calculatorCard = screen
      .getByRole("region", { name: "Scientific calculator" })
      .querySelector<HTMLDivElement>(".calculator-card");
    if (!calculatorCard) throw new Error("Calculator card was not rendered.");

    vi.spyOn(calculatorCard, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 600,
    } as DOMRect);

    const pointerMove = new Event("pointermove", { bubbles: true });
    Object.assign(pointerMove, { clientX: 400, clientY: 0, pointerType: "mouse" });
    fireEvent(calculatorCard, pointerMove);

    expect(calculatorCard.style.getPropertyValue("--card-tilt-x")).toBe("3.50deg");
    expect(calculatorCard.style.getPropertyValue("--card-tilt-y")).toBe("4.50deg");
    expect(calculatorCard.style.getPropertyValue("--pointer-x")).toBe("100.0%");

    fireEvent.pointerLeave(calculatorCard);

    expect(calculatorCard.style.getPropertyValue("--card-tilt-x")).toBe("");
    expect(calculatorCard.style.getPropertyValue("--card-tilt-y")).toBe("");
    expect(calculatorCard.style.getPropertyValue("--pointer-x")).toBe("");
  });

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
