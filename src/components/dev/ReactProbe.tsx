/**
 * DEV/TEST-ONLY component proving the React integration works (ADR-004). Rendered only by
 * tests/unit/react-integration.test.ts (server render, no hydration). Delete once a real island exists (Prompt 09).
 */
import { useState } from 'react';

export default function ReactProbe() {
  const [count, setCount] = useState(0);
  return (
    <button
      type="button"
      data-react-probe
      onClick={() => setCount((c) => c + 1)}
      className="rounded-base border border-border-input px-lg py-sm text-label-lg"
    >
      React island clicks: {count}
    </button>
  );
}
