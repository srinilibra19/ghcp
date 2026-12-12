# ghcp

## Scientific Calculator

A responsive scientific calculator built with React, TypeScript, and Vite.

### Requirements

- Node.js 22.12+, 24+, or 26+
- npm 10 or newer

### Run locally

```sh
npm install
npm run dev
```

### Verify

```sh
npm test
npm run typecheck
npm run build
```

### Features

- Arithmetic with decimals, unary signs, parentheses, operator precedence, and percentages.
- `sin`, `cos`, `tan`, square root, square, powers, `ln`, `log10`, and the `π` and `e` constants.
- Degree/radian mode, with degrees selected initially.
- Four calculator accent colors: lime, ocean, violet, and coral.
- Session-only calculation history and memory controls (`MC`, `MR`, `M+`, `M−`).
- Keyboard input: number/operator keys, `Enter` to calculate, `Backspace` to delete, and `Escape` to clear.
- Accessible controls and a layout that adapts to mobile and desktop screens.

Scientific functions use parentheses, for example `sin(30)` or `sqrt(9)`. Percent converts the entered value to a fraction (for example, `25%` is `0.25`). Invalid or out-of-domain calculations show an error that can be cleared or edited.