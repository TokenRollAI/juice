import { useId, type SVGProps } from 'react';

export function JuiceMark({
  size = 24,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) {
  const uid = useId();
  const bgId = `juice-mark-bg-${uid}`;
  const rimId = `juice-mark-rim-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id={bgId} x1="16" y1="1.5" x2="16" y2="30.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e1e1c" />
          <stop offset="100%" stopColor="#0c0c0b" />
        </linearGradient>
        <linearGradient id={rimId} x1="16" y1="1.5" x2="16" y2="30.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(255,255,255,0.24)" />
          <stop offset="45%" stopColor="rgba(255,255,255,0.06)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.12)" />
        </linearGradient>
      </defs>
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="8.5"
        fill={`url(#${bgId})`}
        stroke={`url(#${rimId})`}
        strokeWidth="1"
      />
      <circle cx="20.5" cy="9" r="2.35" fill="#ffffff" />
      <path
        fill="var(--juice-signal, #ff5a1f)"
        d="M18.25 11.7L22.75 16.2V18.6A6.75 6.75 0 0 1 9.25 18.6H13.75A2.25 2.25 0 0 0 18.25 18.6V11.7Z"
      />
    </svg>
  );
}
