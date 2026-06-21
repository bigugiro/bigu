import { cn } from "@/lib/utils";

interface LogoProps {
  size?: number;
  withWordmark?: boolean;
  className?: string;
}

export function Logo({ size = 32, withWordmark = false, className }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden
      >
        <defs>
          <linearGradient id="biguRing" x1="0" y1="0" x2="40" y2="40">
            <stop offset="0%" stopColor="#3730A3" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <circle
          cx="20"
          cy="20"
          r="14"
          stroke="url(#biguRing)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="70 20"
          transform="rotate(-25 20 20)"
        />
        <path
          d="M30.2 11.5 L34 8 L34 14 Z"
          fill="#3730A3"
        />
        <circle cx="20" cy="20" r="3.5" fill="#84CC16" />
      </svg>
      {withWordmark && (
        <span
          className="text-2xl text-cloud"
          style={{ fontFamily: "var(--font-jakarta)", fontWeight: 800, letterSpacing: "-0.04em" }}
        >
          Bigugiro
        </span>
      )}
    </span>
  );
}
