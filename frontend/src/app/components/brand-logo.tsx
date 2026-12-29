export function BrandLogo({
  size = "md",
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClasses = {
    sm: "text-lg",
    md: "text-[22px]",
    lg: "text-2xl",
  }[size];

  return (
    <span
      className={`inline-flex items-baseline font-logo font-bold leading-none tracking-[-0.035em] text-foreground select-none ${sizeClasses} ${className}`}
    >
      <span>skillsync</span>
      <span className="text-brand-dot" aria-hidden="true">
        .
      </span>
    </span>
  );
}
