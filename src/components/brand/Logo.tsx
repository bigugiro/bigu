import { cn } from "@/lib/utils";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  withWordmark?: boolean;
  className?: string;
}

const sizes = {
  sm: { ring: 22, font: "20px", gap: "5px" },
  md: { ring: 28, font: "26px", gap: "6px" },
  lg: { ring: 36, font: "34px", gap: "8px" },
};

export function Logo({ size = "md", withWordmark = false, className }: LogoProps) {
  const s = sizes[size];

  return (
    <span className={cn("inline-flex items-center", className)} style={{ gap: s.gap }}>
      {/* Anel de giro — integrado visualmente ao B */}
      <svg
        width={s.ring}
        height={s.ring}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden
        style={{ flexShrink: 0 }}
      >
        <path
          d="M20 6 A14 14 0 1 1 7 28"
          stroke="#3730A3"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M4 22 L7.5 30.5 L13 24" fill="none" stroke="#3730A3"
          strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="20" cy="20" r="3.5" fill="#84CC16" />
      </svg>

      {withWordmark && (
        <span
          aria-label="BiguGiro"
          style={{
            fontFamily: "var(--font-fredoka)",
            fontSize: s.font,
            fontWeight: 400,
            letterSpacing: "0.01em",
            lineHeight: 1,
          }}
        >
          <span style={{ color: "#3730A3" }}>Bigu</span>
          <span style={{ color: "#84CC16" }}>Giro</span>
        </span>
      )}
    </span>
  );
}
