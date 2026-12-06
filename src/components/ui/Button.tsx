import { Link } from "react-router-dom";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const baseClasses =
  "inline-flex items-center justify-center gap-2 font-label text-xs font-medium uppercase tracking-[0.18em] transition-all duration-300 ease-cinematic hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-50";

const variantClasses: Record<Variant, string> = {
  primary:
    "border border-accent bg-accent text-bg-primary hover:bg-[#c5ab87] hover:border-[#c5ab87] hover:shadow-[0_10px_24px_rgba(182,154,117,0.22)]",
  outline:
    "border border-border bg-transparent text-text-primary hover:border-accent hover:text-accent hover:shadow-[0_8px_20px_rgba(0,0,0,0.4)]",
  ghost: "border border-transparent text-text-secondary hover:text-text-primary",
};

const sizeClasses: Record<Size, string> = {
  sm: "px-4 py-2.5",
  md: "px-6 py-3.5",
  lg: "px-8 py-4",
};

function buttonStyles(
  variant: Variant = "primary",
  size: Size = "md",
  className = ""
) {
  return `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`.trim();
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonProps) {
  return (
    <button className={buttonStyles(variant, size, className)} {...props}>
      {children}
    </button>
  );
}

interface LinkButtonProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: Variant;
  size?: Size;
  external?: boolean;
  children: ReactNode;
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  external = false,
  className = "",
  children,
  ...props
}: LinkButtonProps) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonStyles(variant, size, className)}
        {...props}
      >
        {children}
      </a>
    );
  }
  return (
    <Link to={href} className={buttonStyles(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
