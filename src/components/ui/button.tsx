import Link from "next/link";
import { cn } from "@/lib/utils";

const base =
  "inline-flex items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition disabled:opacity-60 disabled:pointer-events-none";
const variants = {
  primary: "bg-brand-500 text-white hover:bg-brand-600 px-4 py-2",
  secondary: "bg-white border border-border text-foreground hover:bg-gray-50 px-4 py-2",
  ghost: "text-brand-600 hover:bg-brand-50 px-3 py-1.5",
  danger: "bg-accent-rose text-white hover:opacity-90 px-4 py-2",
};

type Variant = keyof typeof variants;

export function Button({
  children,
  className,
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button className={cn(base, variants[variant], className)} {...props}>
      {children}
    </button>
  );
}

export function LinkButton({
  children,
  href,
  className,
  variant = "primary",
}: {
  children: React.ReactNode;
  href: string;
  className?: string;
  variant?: Variant;
}) {
  return (
    <Link href={href} className={cn(base, variants[variant], className)}>
      {children}
    </Link>
  );
}
