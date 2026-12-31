import { useEffect, useRef, type ReactNode } from 'react';

/** Un curseur ou une couleur : montré pendant le geste, écrit au relâcher, en une seule étape d’annulation. */
export function LiveInput({ type, value, min, max, step = 0.01, label, onPreview, onCommit }: {
  type: 'range' | 'color';
  value: string;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  onPreview: (value: string) => void;
  onCommit: (value: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const commit = useRef(onCommit);
  commit.current = onCommit;
  // L’événement `change` du navigateur attend la fin du geste ; celui de React, non.
  useEffect(() => {
    const element = input.current!;
    const onChange = (): void => commit.current(element.value);
    element.addEventListener('change', onChange);
    return () => element.removeEventListener('change', onChange);
  }, []);
  return <input ref={input} type={type} value={value} min={min} max={max} step={step} aria-label={label} onChange={(event) => onPreview(event.target.value)} />;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3>{title}</h3>
      {children}
    </section>
  );
}
