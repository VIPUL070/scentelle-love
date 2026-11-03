"use client";

import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

const button =
  "inline-flex size-11 items-center justify-center transition-colors hover:bg-candle-surface disabled:pointer-events-none disabled:opacity-40";

export function QuantityStepper({ value, min = 1, max, onChange, label = "Quantity", disabled = false, className }: QuantityStepperProps) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex items-center border border-candle-border", className)}>
      <button type="button" className={button} aria-label="Decrease quantity" disabled={disabled || value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
        <Minus className="size-4" strokeWidth={1.5} />
      </button>
      <span aria-live="polite" className="min-w-10 select-none text-center text-sm tabular-nums">
        {value}
      </span>
      <button type="button" className={button} aria-label="Increase quantity" disabled={disabled || value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
        <Plus className="size-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
