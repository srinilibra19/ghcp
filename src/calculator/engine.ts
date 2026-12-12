export type AngleMode = "DEG" | "RAD";

export type CalculatorErrorCode =
  | "syntax"
  | "division-by-zero"
  | "domain"
  | "non-finite";

export class CalculatorError extends Error {
  constructor(
    message: string,
    readonly code: CalculatorErrorCode = "syntax",
  ) {
    super(message);
    this.name = "CalculatorError";
  }
}

type Token =
  | { kind: "number"; value: number }
  | { kind: "identifier"; value: string }
  | { kind: "operator"; value: Operator }
  | { kind: "paren"; value: "(" | ")" };

type Operator = "+" | "-" | "*" | "/" | "^" | "%";

const numberPattern = /^(?:(?:\d+\.?\d*)|(?:\.\d+))(?:[eE][+-]?\d+)?/;

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let position = 0;

  while (position < source.length) {
    const remaining = source.slice(position);
    const whitespace = remaining.match(/^\s+/);
    if (whitespace) {
      position += whitespace[0].length;
      continue;
    }

    const number = remaining.match(numberPattern);
    if (number) {
      const value = Number(number[0]);
      if (!Number.isFinite(value)) {
        throw new CalculatorError("That number is outside the supported range.", "non-finite");
      }
      tokens.push({ kind: "number", value });
      position += number[0].length;
      continue;
    }

    const identifier = remaining.match(/^[a-zA-Z][a-zA-Z0-9]*/);
    if (identifier) {
      tokens.push({ kind: "identifier", value: identifier[0].toLowerCase() });
      position += identifier[0].length;
      continue;
    }

    const character = source[position];
    if (
      character === "+" ||
      character === "-" ||
      character === "*" ||
      character === "/" ||
      character === "^" ||
      character === "%"
    ) {
      tokens.push({ kind: "operator", value: character });
    } else if (character === "(" || character === ")") {
      tokens.push({ kind: "paren", value: character });
    } else {
      throw new CalculatorError(`Unexpected character "${character}".`);
    }
    position += 1;
  }

  return tokens;
}

class Parser {
  private position = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly angleMode: AngleMode,
  ) {}

  parse(): number {
    if (this.tokens.length === 0) {
      throw new CalculatorError("Enter a calculation first.");
    }

    const value = this.parseAdditive();
    if (this.position < this.tokens.length) {
      throw new CalculatorError("There is an unexpected value or operator.");
    }
    return this.ensureFinite(value);
  }

  private parseAdditive(): number {
    let value = this.parseMultiplicative();
    while (this.matchOperator("+") || this.matchOperator("-")) {
      const operator = this.previous().value;
      const right = this.parseMultiplicative();
      value = operator === "+" ? value + right : value - right;
      this.ensureFinite(value);
    }
    return value;
  }

  private parseMultiplicative(): number {
    let value = this.parseUnary();
    while (this.matchOperator("*") || this.matchOperator("/")) {
      const operator = this.previous().value;
      const right = this.parseUnary();
      if (operator === "/" && right === 0) {
        throw new CalculatorError("Cannot divide by zero.", "division-by-zero");
      }
      value = operator === "*" ? value * right : value / right;
      this.ensureFinite(value);
    }
    return value;
  }

  private parseUnary(): number {
    if (this.matchOperator("+")) {
      return this.parseUnary();
    }
    if (this.matchOperator("-")) {
      return this.ensureFinite(-this.parseUnary());
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    if (this.matchOperator("^")) {
      return this.ensureFinite(Math.pow(base, this.parseUnary()));
    }
    return base;
  }

  private parsePostfix(): number {
    let value = this.parsePrimary();
    while (this.matchOperator("%")) {
      value /= 100;
    }
    return this.ensureFinite(value);
  }

  private parsePrimary(): number {
    const token = this.peek();
    if (!token) {
      throw new CalculatorError("The expression is incomplete.");
    }

    if (token.kind === "number") {
      this.position += 1;
      return token.value;
    }

    if (token.kind === "paren" && token.value === "(") {
      this.position += 1;
      const value = this.parseAdditive();
      if (!this.matchParen(")")) {
        throw new CalculatorError("Add a closing parenthesis.");
      }
      return value;
    }

    if (token.kind === "identifier") {
      this.position += 1;
      if (token.value === "pi") return Math.PI;
      if (token.value === "e") return Math.E;
      return this.parseFunction(token.value);
    }

    throw new CalculatorError("Add a number or function to complete the expression.");
  }

  private parseFunction(name: string): number {
    if (!["sin", "cos", "tan", "sqrt", "ln", "log10"].includes(name)) {
      throw new CalculatorError(`Unknown function "${name}".`);
    }
    if (!this.matchParen("(")) {
      throw new CalculatorError(`Add parentheses after ${name}.`);
    }
    const argument = this.parseAdditive();
    if (!this.matchParen(")")) {
      throw new CalculatorError("Add a closing parenthesis.");
    }

    let value: number;
    switch (name) {
      case "sin":
        value = Math.sin(this.toRadians(argument));
        break;
      case "cos":
        value = Math.cos(this.toRadians(argument));
        break;
      case "tan": {
        const radians = this.toRadians(argument);
        if (Math.abs(Math.cos(radians)) < 1e-12) {
          throw new CalculatorError("Tangent is undefined at this angle.", "domain");
        }
        value = Math.tan(radians);
        break;
      }
      case "sqrt":
        if (argument < 0) {
          throw new CalculatorError("Square root needs a non-negative number.", "domain");
        }
        value = Math.sqrt(argument);
        break;
      case "ln":
      case "log10":
        if (argument <= 0) {
          throw new CalculatorError("Logarithms need a number greater than zero.", "domain");
        }
        value = name === "ln" ? Math.log(argument) : Math.log10(argument);
        break;
      default:
        throw new CalculatorError(`Unknown function "${name}".`);
    }
    return this.ensureFinite(value);
  }

  private toRadians(value: number): number {
    return this.angleMode === "DEG" ? (value * Math.PI) / 180 : value;
  }

  private ensureFinite(value: number): number {
    if (!Number.isFinite(value)) {
      throw new CalculatorError("The result is outside the supported range.", "non-finite");
    }
    return value;
  }

  private matchOperator(value: Operator): boolean {
    const token = this.peek();
    if (token?.kind === "operator" && token.value === value) {
      this.position += 1;
      return true;
    }
    return false;
  }

  private matchParen(value: "(" | ")"): boolean {
    const token = this.peek();
    if (token?.kind === "paren" && token.value === value) {
      this.position += 1;
      return true;
    }
    return false;
  }

  private peek(): Token | undefined {
    return this.tokens[this.position];
  }

  private previous(): Extract<Token, { kind: "operator" }> {
    const token = this.tokens[this.position - 1];
    if (token?.kind !== "operator") {
      throw new CalculatorError("The expression is incomplete.");
    }
    return token;
  }
}

export function evaluateExpression(source: string, angleMode: AngleMode = "DEG"): number {
  return new Parser(tokenize(source), angleMode).parse();
}
