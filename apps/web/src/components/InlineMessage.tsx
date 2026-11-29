import type { ReactNode } from "react";

type InlineMessageProps = {
  children: ReactNode;
  variant?: "error" | "status";
};

export function InlineMessage({
  children,
  variant = "status",
}: InlineMessageProps) {
  return (
    <p
      className={`${variant}-message`}
      role={variant === "error" ? "alert" : "status"}
    >
      {children}
    </p>
  );
}
