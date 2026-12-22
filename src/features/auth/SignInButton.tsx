"use client";

import { useState, type ReactNode } from "react";
import { Button, type ButtonBlock, type ButtonVariant } from "@/components/ui/Button";
import { SignInSheet } from "./SignInSheet";

type SignInButtonProps = {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  arrow?: boolean;
  block?: ButtonBlock;
  className?: string;
  children: ReactNode;
};

export function SignInButton({ variant = "ink", size = "lg", arrow, block, className, children }: SignInButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size={size} arrow={arrow} block={block} className={className} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <SignInSheet
        open={open}
        onOpenChange={setOpen}
        title="Welcome in"
        reason="Sign in with Google or your email. Everything you make is kept in your account, on any phone."
      />
    </>
  );
}
