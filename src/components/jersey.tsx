interface JerseyProps {
  color?: string;
  size?: "sm" | "md" | "lg";
}

const SIZES = { sm: 40, md: 64, lg: 96 } as const;

export function Jersey({ color = "#ffffff", size = "md" }: JerseyProps) {
  const px = SIZES[size];

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Sleeves */}
      <path
        d="M8 16L18 12V28L8 24V16Z"
        fill={color}
        opacity={0.85}
      />
      <path
        d="M56 16L46 12V28L56 24V16Z"
        fill={color}
        opacity={0.85}
      />
      {/* Body */}
      <path
        d="M18 12C18 12 22 8 32 8C42 8 46 12 46 12V52C46 54 44 56 42 56H22C20 56 18 54 18 52V12Z"
        fill={color}
      />
      {/* Collar */}
      <path
        d="M26 8C26 8 28 11 32 11C36 11 38 8 38 8"
        stroke="rgba(0,0,0,0.3)"
        strokeWidth={1.5}
        fill="none"
      />
    </svg>
  );
}
