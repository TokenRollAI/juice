export function JuiceMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + (i * 45 + 15) + ' 20 20)'}
          d="M18.95 16.25 14.5 4.62Q13.78 2.48 15.96 1.85Q20 .94 24.04 1.85Q26.22 2.48 25.5 4.62L21.05 16.25Q20 18.72 18.95 16.25Z"
        />
      ))}
    </svg>
  );
}
