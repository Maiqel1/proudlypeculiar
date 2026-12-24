"use client";

import { useEffect, useState } from "react";
import { Button, type ButtonSize, type ButtonVariant } from "./Button";

type TwoTapProps = {
  label: string;
  confirm: string;
  onConfirm: () => void;
  variant?: ButtonVariant;
  armedVariant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  disabled?: boolean;
};

export function TwoTap({ label, confirm, onConfirm, variant = "soft", armedVariant = "ink", size = "sm", className, disabled }: TwoTapProps) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 3500);
    return () => window.clearTimeout(t);
  }, [armed]);
  return (
    <Button
      variant={armed ? armedVariant : variant}
      size={size}
      className={className}
      disabled={disabled}
      onClick={() => {
        if (armed) onConfirm();
        else setArmed(true);
      }}
    >
      {armed ? confirm : label}
    </Button>
  );
}
