import { Calculator } from "./components/Calculator";

export default function App() {
  return (
    <main className="app-shell">
      <header className="app-header">
        <a className="brand" href="/" aria-label="Scientific Calculator home">
          <span className="brand-mark" aria-hidden="true">∑</span>
          <span>Calc<span className="brand-accent">ulate</span></span>
        </a>
        <p>Clear thinking, calculated.</p>
      </header>
      <Calculator />
      <footer className="app-footer">A little precision goes a long way.</footer>
    </main>
  );
}
