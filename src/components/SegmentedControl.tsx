"use client";

import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import styles from "./SegmentedControl.module.css";

type Value = string | number;
const arrowSteps: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

type Props<T extends Value> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  panelId?: string;
  disabled?: boolean;
  className?: string;
};

export function SegmentedControl<T extends Value>({
  label, options, value, onChange, panelId, disabled = false, className,
}: Props<T>) {
  const root = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const group = root.current;
    const indicator = pill.current;
    if (!group || !indicator) return;

    const buttons = group.querySelectorAll("button");
    const active = group.querySelector<HTMLButtonElement>('[data-selected="true"]');
    if (!active) return;

    function place() {
      if (!active || !indicator || !group) return;
      indicator.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
      indicator.style.width = `${active.offsetWidth}px`;
      indicator.style.height = `${active.offsetHeight}px`;
      group.dataset.measured = "true";
    }

    place();
    const observer = new ResizeObserver(place);
    observer.observe(group);
    buttons.forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [options, value]);

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = arrowSteps[event.key];
    if (step === undefined && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    if (disabled) return;

    let next = (index + (step ?? 0) + options.length) % options.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = options.length - 1;
    root.current?.querySelectorAll("button")[next]?.focus();
    onChange(options[next].value);
  }

  return (
    <div
      ref={root}
      className={className ? `${styles.control} ${className}` : styles.control}
      role={panelId ? "tablist" : "radiogroup"}
      aria-label={label}
      aria-disabled={disabled || undefined}
    >
      <span className={styles.pill} ref={pill} aria-hidden="true" />
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            className={styles.option}
            role={panelId ? "tab" : "radio"}
            id={panelId ? `${panelId}-tab-${option.value}` : undefined}
            aria-controls={panelId}
            aria-selected={panelId ? selected : undefined}
            aria-checked={panelId ? undefined : selected}
            aria-disabled={disabled || undefined}
            data-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => { if (!disabled && !selected) onChange(option.value); }}
            onKeyDown={(event) => move(event, index)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
