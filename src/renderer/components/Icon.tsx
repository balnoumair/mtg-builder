const shapes = {
  settings: (
    <>
      <path d="M1 3.5h2.5m3 0H12M1 9.5h5.5m3 0H12" />
      <circle cx="5" cy="3.5" r="1.5" />
      <circle cx="8" cy="9.5" r="1.5" />
    </>
  ),
  search: (
    <>
      <circle cx="5.5" cy="5.5" r="4" />
      <path d="m8.5 8.5 3.5 3.5" />
    </>
  ),
  list: <path d="M1.5 2.5h.2m3 0h7M1.5 6.5h.2m3 0h7M1.5 10.5h.2m3 0h7" />,
  color: (
    <>
      <circle cx="6.5" cy="6.5" r="5.2" />
      <circle cx="6.5" cy="6.5" r="1" fill="currentColor" />
    </>
  ),
  mana: <path d="m6.5 1 4.8 2.7v5.6L6.5 12 1.7 9.3V3.7Z" />,
  type: (
    <>
      <path d="M6.5 1 9 5H4ZM1.5 7.5h4v4h-4z" />
      <circle cx="9.5" cy="9.5" r="2" />
    </>
  ),
  split: (
    <>
      <rect x="1" y="1.5" width="11" height="10" rx="1.5" />
      <path d="M6.5 1.5v10" />
    </>
  ),
  browser: (
    <>
      <rect x="1" y="1.5" width="11" height="10" rx="1.5" />
      <path d="M1 4.5h11m-7.5 0v7" />
    </>
  ),
  bookmark: <path d="M3 1.5h7v10l-3.5-2.4L3 11.5z" />,
  grid: (
    <>
      <rect x="1.5" y="1.5" width="4" height="4" rx="0.5" />
      <rect x="7.5" y="1.5" width="4" height="4" rx="0.5" />
      <rect x="1.5" y="7.5" width="4" height="4" rx="0.5" />
      <rect x="7.5" y="7.5" width="4" height="4" rx="0.5" />
    </>
  ),
  box: (
    <>
      <path d="M6.5 1L11.5 3.2v6.6L6.5 12L1.5 9.8V3.2L6.5 1z" />
      <path d="M1.5 3.2L6.5 5.4L11.5 3.2M6.5 5.4V12" />
    </>
  ),
  stack: (
    <>
      <path d="M1.5 4L6.5 1.7L11.5 4L6.5 6.3L1.5 4z" />
      <path d="M1.5 6.5L6.5 8.8L11.5 6.5" />
      <path d="M1.5 9L6.5 11.3L11.5 9" />
    </>
  ),
  people: (
    <>
      <circle cx="5" cy="4.3" r="2.1" />
      <path d="M1.6 11.2c0-1.9 1.5-3.2 3.4-3.2s3.4 1.3 3.4 3.2" />
      <path d="M9 2.6a2.1 2.1 0 010 3.9M9.6 8.3c1.2.4 1.9 1.5 1.9 2.9" />
    </>
  ),
};

export type IconName = keyof typeof shapes;

export default function Icon({ icon, size = 15 }: { icon: IconName; size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 13 13" fill="none" strokeWidth="1.1">
      {shapes[icon]}
    </svg>
  );
}
