import { useEffect, useState, type CSSProperties, type PointerEvent } from "react";
import {
  CalculatorError,
  evaluateExpression,
  type AngleMode,
} from "../calculator/engine";

type InputKind =
  | "digit"
  | "decimal"
  | "operator"
  | "postfix"
  | "function"
  | "constant"
  | "parenthesis";

type ButtonAction = "clear" | "delete" | "equals" | "sign" | "angle";

interface CalculatorButton {
  label: string;
  accessibleName?: string;
  token?: string;
  kind?: InputKind;
  action?: ButtonAction;
  tone?: "muted" | "accent" | "operator";
}

interface HistoryEntry {
  expression: string;
  result: number;
}

interface AppearanceColors {
  calculatorBackground: string;
  buttonBackground: string;
  buttonForeground: string;
}

type CalculatorStyle = CSSProperties & {
  "--calculator-background": string;
  "--button-background": string;
  "--button-foreground": string;
};

const defaultAppearanceColors: AppearanceColors = {
  calculatorBackground: "#1c2333",
  buttonBackground: "#202738",
  buttonForeground: "#edf0f7",
};

const calculatorColors = [
  { name: "lime", label: "Lime", value: "#a7f078" },
  { name: "ocean", label: "Ocean", value: "#80b8ff" },
  { name: "violet", label: "Violet", value: "#c1a0ff" },
  { name: "coral", label: "Coral", value: "#ff91b4" },
] as const;

const scientificButtons: CalculatorButton[] = [
  { label: "sin", token: "sin(", kind: "function" },
  { label: "cos", token: "cos(", kind: "function" },
  { label: "tan", token: "tan(", kind: "function" },
  { label: "√", accessibleName: "Square root", token: "sqrt(", kind: "function" },
  { label: "x²", accessibleName: "Square", token: "^2", kind: "operator" },
  { label: "xʸ", accessibleName: "Power", token: "^", kind: "operator" },
  { label: "ln", token: "ln(", kind: "function" },
  { label: "log", accessibleName: "Log base 10", token: "log10(", kind: "function" },
  { label: "π", accessibleName: "Pi", token: "pi", kind: "constant" },
  { label: "e", token: "e", kind: "constant" },
  { label: "(", token: "(", kind: "parenthesis" },
  { label: ")", token: ")", kind: "parenthesis" },
];

const keypadButtons: CalculatorButton[] = [
  { label: "AC", accessibleName: "Clear", action: "clear", tone: "muted" },
  { label: "DEL", accessibleName: "Delete last character", action: "delete", tone: "muted" },
  { label: "%", token: "%", kind: "postfix", tone: "muted" },
  { label: "÷", accessibleName: "Divide", token: "/", kind: "operator", tone: "operator" },
  { label: "7", token: "7", kind: "digit" },
  { label: "8", token: "8", kind: "digit" },
  { label: "9", token: "9", kind: "digit" },
  { label: "×", accessibleName: "Multiply", token: "*", kind: "operator", tone: "operator" },
  { label: "4", token: "4", kind: "digit" },
  { label: "5", token: "5", kind: "digit" },
  { label: "6", token: "6", kind: "digit" },
  { label: "−", accessibleName: "Subtract", token: "-", kind: "operator", tone: "operator" },
  { label: "1", token: "1", kind: "digit" },
  { label: "2", token: "2", kind: "digit" },
  { label: "3", token: "3", kind: "digit" },
  { label: "+", accessibleName: "Add", token: "+", kind: "operator", tone: "operator" },
  { label: "±", accessibleName: "Change sign", action: "sign", tone: "muted" },
  { label: "0", token: "0", kind: "digit" },
  { label: ".", token: ".", kind: "decimal" },
  { label: "=", accessibleName: "Evaluate expression", action: "equals", tone: "accent" },
];

export function Calculator() {
  const [expression, setExpression] = useState("0");
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [angleMode, setAngleMode] = useState<AngleMode>("DEG");
  const [calculatorColor, setCalculatorColor] = useState<(typeof calculatorColors)[number]["name"]>("lime");
  const [appearanceColors, setAppearanceColors] = useState(defaultAppearanceColors);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [memory, setMemory] = useState(0);
  const [hasMemory, setHasMemory] = useState(false);
  const calculatorStyle: CalculatorStyle = {
    "--calculator-background": appearanceColors.calculatorBackground,
    "--button-background": appearanceColors.buttonBackground,
    "--button-foreground": appearanceColors.buttonForeground,
  };

  function updateAppearanceColor(color: keyof AppearanceColors, value: string) {
    setAppearanceColors((current) => ({ ...current, [color]: value }));
  }

  function tiltCalculatorCard(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    const pointerX = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    const pointerY = Math.min(1, Math.max(0, (event.clientY - bounds.top) / bounds.height));
    const card = event.currentTarget;
    card.style.setProperty("--card-tilt-x", `${((0.5 - pointerY) * 7).toFixed(2)}deg`);
    card.style.setProperty("--card-tilt-y", `${((pointerX - 0.5) * 9).toFixed(2)}deg`);
    card.style.setProperty("--pointer-x", `${(pointerX * 100).toFixed(1)}%`);
    card.style.setProperty("--pointer-y", `${(pointerY * 100).toFixed(1)}%`);
  }

  function resetCalculatorCardTilt(event: PointerEvent<HTMLDivElement>) {
    for (const property of ["--card-tilt-x", "--card-tilt-y", "--pointer-x", "--pointer-y"]) {
      event.currentTarget.style.removeProperty(property);
    }
  }

  function clear() {
    setExpression("0");
    setResult(null);
    setError("");
    setJustEvaluated(false);
  }

  function appendToken(token: string, kind: InputKind) {
    setError("");
    setResult(null);
    setExpression((current) => {
      let next = current;
      if (justEvaluated && kind !== "operator" && kind !== "postfix") {
        next = "";
      } else if (current === "0" && (kind === "digit" || kind === "decimal" || kind === "function" || kind === "constant" || (kind === "parenthesis" && token === "("))) {
        next = "";
      }

      if (kind === "decimal") {
        const currentEntry = next.split(/[+\-*\/^()%]/).pop() ?? "";
        if (currentEntry.includes(".")) return current;
        if (!currentEntry) return `${next}0.`;
      }
      return next + token;
    });
    setJustEvaluated(false);
  }

  function deleteLast() {
    setExpression((current) => {
      const next = current.slice(0, -1);
      return next || "0";
    });
    setResult(null);
    setError("");
    setJustEvaluated(false);
  }

  function evaluateCurrent(): number | null {
    try {
      return evaluateExpression(expression, angleMode);
    } catch (caught) {
      if (!(caught instanceof CalculatorError)) throw caught;
      setError(caught.message);
      return null;
    }
  }

  function calculate() {
    setError("");
    const value = evaluateCurrent();
    if (value === null) return;

    setHistory((current) => [{ expression, result: value }, ...current]);
    setExpression(String(value));
    setResult(value);
    setJustEvaluated(true);
  }

  function toggleSign() {
    setError("");
    setResult(null);
    setJustEvaluated(false);
    setExpression((current) => {
      const numberMatch = current.match(/(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/);
      if (!numberMatch || numberMatch.index === undefined) {
        return current.startsWith("-(") && current.endsWith(")")
          ? current.slice(2, -1)
          : `-(${current})`;
      }

      const numberStart = numberMatch.index;
      const prefix = current.slice(0, numberStart);
      const trailingSign = prefix.slice(-1);
      if (trailingSign === "+" || trailingSign === "-") {
        const beforeSign = prefix.slice(0, -1);
        const signIsUnary = !beforeSign || /[+\-*/^(]$/.test(beforeSign);
        if (signIsUnary) {
          if (trailingSign === "-") {
            return `${beforeSign}${numberMatch[0]}${current.slice(numberStart + numberMatch[0].length)}`;
          }
          return `${beforeSign}-${numberMatch[0]}${current.slice(numberStart + numberMatch[0].length)}`;
        }
        return `${beforeSign}${trailingSign === "+" ? "-" : "+"}${numberMatch[0]}${current.slice(numberStart + numberMatch[0].length)}`;
      }

      if (/[*/^(]$/.test(prefix)) {
        return `${prefix}-${numberMatch[0]}${current.slice(numberStart + numberMatch[0].length)}`;
      }
      if (!prefix) return `-${current}`;
      return `-(${current})`;
    });
  }

  function handleAction(action: ButtonAction) {
    switch (action) {
      case "clear":
        clear();
        break;
      case "delete":
        deleteLast();
        break;
      case "equals":
        calculate();
        break;
      case "sign":
        toggleSign();
        break;
      case "angle":
        setAngleMode((current) => (current === "DEG" ? "RAD" : "DEG"));
        setError("");
        break;
    }
  }

  function handleButton(button: CalculatorButton) {
    if (button.action) {
      handleAction(button.action);
    } else if (button.token && button.kind) {
      appendToken(button.token, button.kind);
    }
  }

  function updateMemory(direction: 1 | -1) {
    const value = evaluateCurrent();
    if (value === null) return;
    setMemory((current) => current + direction * value);
    setHasMemory(true);
    setError("");
  }

  function recallMemory() {
    appendToken(String(memory), "constant");
  }

  function reuseHistory(entry: HistoryEntry) {
    setExpression(String(entry.result));
    setResult(entry.result);
    setError("");
    setJustEvaluated(true);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const digit = /^[0-9]$/.test(event.key);
      if (digit) {
        event.preventDefault();
        appendToken(event.key, "digit");
      } else if (event.key === ".") {
        event.preventDefault();
        appendToken(".", "decimal");
      } else if (["+", "-", "*", "/", "^", "%"].includes(event.key)) {
        event.preventDefault();
        appendToken(event.key, event.key === "%" ? "postfix" : "operator");
      } else if (event.key === "(" || event.key === ")") {
        event.preventDefault();
        appendToken(event.key, "parenthesis");
      } else if (event.key === "Enter" || event.key === "=") {
        event.preventDefault();
        calculate();
      } else if (event.key === "Backspace") {
        event.preventDefault();
        deleteLast();
      } else if (event.key === "Escape") {
        event.preventDefault();
        clear();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const displayValue = result === null ? expression : formatNumber(result);

  return (
    <section
      className="calculator-layout"
      aria-label="Scientific calculator"
      data-color={calculatorColor}
      style={calculatorStyle}
    >
      <div
        className="calculator-card"
        onPointerMove={tiltCalculatorCard}
        onPointerLeave={resetCalculatorCardTilt}
        onPointerCancel={resetCalculatorCardTilt}
      >
        <div className="calculator-toolbar">
          <div className="mode-label">
            <span className="status-dot" aria-hidden="true" />
            SCIENTIFIC
          </div>
          <div className="calculator-toolbar-controls">
            <div className="color-picker" role="group" aria-label="Accent color palette">
              <span className="color-picker-label">Accent</span>
              {calculatorColors.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  className="color-option"
                  aria-label={`${color.label} calculator color`}
                  aria-pressed={calculatorColor === color.name}
                  onClick={() => setCalculatorColor(color.name)}
                >
                  <span className="color-swatch" style={{ backgroundColor: color.value }} aria-hidden="true" />
                </button>
              ))}
            </div>
            <button
              type="button"
              className="mode-toggle"
              aria-label={`Angle mode: ${angleMode}. Switch to ${angleMode === "DEG" ? "radians" : "degrees"}`}
              onClick={() => handleAction("angle")}
            >
              {angleMode}
              <span aria-hidden="true">⌄</span>
            </button>
          </div>
        </div>

        <details className="appearance-settings">
          <summary>Customize colors</summary>
          <div className="appearance-controls">
            <label className="appearance-control">
              <span>Calculator background</span>
              <input
                type="color"
                value={appearanceColors.calculatorBackground}
                onChange={(event) => updateAppearanceColor("calculatorBackground", event.currentTarget.value)}
              />
            </label>
            <label className="appearance-control">
              <span>Button background</span>
              <input
                type="color"
                value={appearanceColors.buttonBackground}
                onChange={(event) => updateAppearanceColor("buttonBackground", event.currentTarget.value)}
              />
            </label>
            <label className="appearance-control">
              <span>Button text</span>
              <input
                type="color"
                value={appearanceColors.buttonForeground}
                onChange={(event) => updateAppearanceColor("buttonForeground", event.currentTarget.value)}
              />
            </label>
            <button
              type="button"
              className="appearance-reset"
              onClick={() => setAppearanceColors(defaultAppearanceColors)}
            >
              Reset colors
            </button>
          </div>
        </details>

        <div className={`display-panel${error ? " display-error" : ""}`}>
          <div className="expression-line" data-testid="expression">
            {error ? "Calculation needs attention" : expression}
          </div>
          <output className="result-line" data-testid="display-value" aria-live="polite">
            {error ? "Error" : displayValue}
          </output>
          <div className="error-message" role="alert" aria-live="assertive">
            {error}
          </div>
        </div>

        <div className="memory-row" aria-label="Memory controls">
          <button type="button" className="memory-button" onClick={() => { setMemory(0); setHasMemory(false); setError(""); }}>MC</button>
          <button type="button" className="memory-button" onClick={recallMemory}>MR</button>
          <button type="button" className="memory-button" onClick={() => updateMemory(1)}>M+</button>
          <button type="button" className="memory-button" onClick={() => updateMemory(-1)}>M−</button>
          <span className={`memory-indicator${hasMemory ? " is-active" : ""}`} aria-label={hasMemory ? "Memory contains a value" : "Memory is empty"}>
            M
          </span>
        </div>

        <div className="scientific-grid" aria-label="Scientific functions">
          {scientificButtons.map((button) => (
            <button
              key={button.label}
              type="button"
              className="key key-scientific"
              aria-label={button.accessibleName ?? button.label}
              onClick={() => handleButton(button)}
            >
              {button.label}
            </button>
          ))}
        </div>

        <div className="keypad-grid" aria-label="Number pad">
          {keypadButtons.map((button) => (
            <button
              key={button.label}
              type="button"
              className={`key${button.tone ? ` key-${button.tone}` : ""}`}
              aria-label={button.accessibleName ?? button.label}
              onClick={() => handleButton(button)}
            >
              {button.label}
            </button>
          ))}
        </div>
        <p className="keyboard-hint">Keyboard ready <span>·</span> Enter = calculate <span>·</span> Esc = clear</p>
      </div>

      <aside className="history-card" aria-label="Calculation history">
        <div className="history-heading">
          <div>
            <p className="eyebrow">YOUR WORKSPACE</p>
            <h2>History</h2>
          </div>
          <span className="history-count">{history.length}</span>
        </div>
        {history.length === 0 ? (
          <div className="history-empty">
            <span aria-hidden="true">↗</span>
            <p>Your calculations will show up here.</p>
            <small>Run a calculation to get started.</small>
          </div>
        ) : (
          <ol className="history-list">
            {history.map((entry, index) => (
              <li key={`${entry.expression}-${index}`}>
                <button
                  type="button"
                  className="history-entry"
                  aria-label={`Use calculation ${entry.expression} equals ${formatNumber(entry.result)}`}
                  onClick={() => reuseHistory(entry)}
                >
                  <span className="history-expression">{entry.expression}</span>
                  <span className="history-result">{formatNumber(entry.result)}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
        <div className="history-note">
          <span className="note-icon" aria-hidden="true">i</span>
          History and memory stay in this session.
        </div>
      </aside>
    </section>
  );
}

function formatNumber(value: number): string {
  if (Object.is(value, -0)) return "0";
  return new Intl.NumberFormat(undefined, { maximumSignificantDigits: 12 }).format(value);
}
