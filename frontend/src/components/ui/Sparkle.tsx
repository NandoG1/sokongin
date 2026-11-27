import type { CSSProperties } from "react";

type SparkleProps = {
  size?: number;
  color?: string;
  className?: string;
  style?: CSSProperties;
};

/** The four-point sparkle from the brand board. Decorative only. */
export function Sparkle({ size = 24, color = "var(--yellow-400)", className, style }: SparkleProps) {
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        style={{ fill: color }}
        d="M12 0c.7 6.2 4.2 10.4 12 12-7.8 1.6-11.3 5.8-12 12-.7-6.2-4.2-10.4-12-12C7.8 10.4 11.3 6.2 12 0Z"
      />
    </svg>
  );
}
