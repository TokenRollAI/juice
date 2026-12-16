import { printInks, type Accent } from './palette.ts';

export function JuiceMark({ accent }: { accent: Accent }) {
  const [fruit, shade] = printInks.fruit[accent];
  return (
    <svg width="42" height="42" viewBox="0 0 64 64" fill={fruit} strokeLinecap="round" aria-hidden="true">
      <g transform="translate(30 26.8) rotate(-22) scale(1 .96)">
        <path fill={printInks.black} d="M-31 1v4.8a31 31 0 0 0 62 0V1Z" />
        <path fill={shade} d="M-31 1v1.9a31 31 0 0 0 62 0V1Z" />
        <path d="M-30 0H30Q31 0 31 1C30.5 17.7 16.6 31 0 31S-30.5 17.7-31 1Q-31 0-30 0Z" />
        <path fill={printInks.paper} d="M-26.5 0a26.5 26.5 0 0 0 53 0Z" />
        <path d="M-24 0H-3L-18.2 14.2Q-19 15-19.8 14A24 24 0 0 1-24 0Z
          M-17 16.6-1.2 2.2-1 23Q-1 24-2 24A24 24 0 0 1-17 17.3Q-17.4 17-17 16.6Z
          M1.3 2.3 16.1 16.8Q16.8 17.6 16 18.1A24 24 0 0 1 2 24Q1.1 24 1.1 23Z
          M18.4 15.2A24 24 0 0 0 24 0H3L17 15.2Q17.7 16 18.4 15.2Z" />
        {/* Round caps keep the short rows of ink inside the four wedges. */}
        <g fill="none" stroke={shade}>
          <path strokeWidth="2.6" d="M-20.6 3.8h0M-19 7.5h0M-17.4 11.2h0M-11.8 17.1h0M-8.1 18.7h0M-4.4 20.3h0M4.2 20.3h0M7.9 18.7h0M11.6 17.1h0" />
          <path strokeWidth="1.8" d="M-16.2 4h0M-14.6 7.7h0M-8.7 14.1h0M-5 15.7h0M5 15.7h0M8.7 14.1h0M17.4 11.2h0M19 7.5h0M20.6 3.8h0" />
          <path strokeWidth="1.1" d="M-12 4.6h0M-5 12h0M5 12h0M14.6 7.7h0M16.2 4h0" />
        </g>
        <path d="M-3-4C-5-17-10-23-15-19C-21-13-12-10-3-4ZM-11-3C-19-10-27-13-29-7C-31-1-22-3-11-3Z" />
        <g className="logo-leaf">
          <path fill={printInks.blue} d="M1-3.8C4-15.5 15-18.8 26.5-14.8Q20-1 1-3.8Z" />
          <path fill={printInks.black} d="M1-3.8Q7-10.5 22-13.4Q12-10.8 6.2-3.5Q3-3.45 1-3.8Z" />
          <path stroke={printInks.black} strokeWidth="1.75" d="M10.8-5.8h0M13.9-6.9h0M17-8h0M16-9.8h0M19.1-10.9h0M22.2-12h0" />
        </g>
      </g>
    </svg>
  );
}
