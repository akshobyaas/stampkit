export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <img
      src="/images/stampkit-icon.webp"
      alt=""
      aria-hidden="true"
      width={64}
      height={64}
      className={`rounded-[22%] object-cover select-none ${className}`}
    />
  );
}
