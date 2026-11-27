import React from 'react';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 30,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M16 3l11 4v8c0 7-4.6 11.6-11 14C9.6 26.6 5 22 5 15V7z"
      stroke="var(--fg-accent, #FFB800)"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <circle
      cx="16"
      cy="15"
      r="6"
      stroke="var(--fg-accent, #FFB800)"
      strokeWidth="1.5"
      strokeDasharray="2 3"
    />
    <circle cx="16" cy="15" r="2.6" fill="var(--fg-accent, #FFB800)" />
  </svg>
);

