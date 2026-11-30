type LogoVariant = "horizontal" | "compact" | "mark";
type LogoTheme = "light" | "dark" | "monochrome";

export default function BrandLogo({
  variant = "horizontal",
  theme = "light",
  className = "",
}: {
  variant?: LogoVariant;
  theme?: LogoTheme;
  className?: string;
}) {
  return (
    <span
      className={`brand-logo brand-logo-${variant} brand-logo-${theme} ${className}`.trim()}
      role={variant === "mark" ? "img" : undefined}
      aria-label={variant === "mark" ? "PackPool" : undefined}
    >
      <svg className="brand-logo-symbol" viewBox="0 0 40 40" aria-hidden="true">
        <rect className="brand-logo-tile" x="1" y="1" width="38" height="38" rx="6" />
        <path className="brand-logo-glyph" d="M8 11.5 20 5.5l12 6-12 6-12-6Z" />
        <path className="brand-logo-glyph" d="m8 18.5 12 6 12-6M8 25.5l12 6 12-6" />
        <path className="brand-logo-glyph" d="M20 17.5v7" />
      </svg>
      {variant !== "mark" && <span className="brand-logo-wordmark">PackPool</span>}
    </span>
  );
}
