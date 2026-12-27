export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="28" height="28" rx="6" fill="currentColor" className="text-brand" />
      <path
        d="M11 8.5a3 3 0 1 1 6 0c0 1.4-.9 2.3-1.2 3.7l-.3 1.8h-3l-.3-1.8C11.9 10.8 11 9.9 11 8.5Z"
        fill="#FFFFFF"
      />
      <rect x="7" y="14.5" width="14" height="3.2" rx="1" fill="#FFFFFF" />
      <rect x="6" y="19" width="16" height="2.4" rx="1" fill="#FFFFFF" fillOpacity="0.72" />
    </svg>
  );
}
