const sizePx = { sm: 40, md: 64, lg: 96 };

function Jersey({ color = '#1a9fe0', size = 'md' }) {
  const px = sizePx[size] || sizePx.md;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M50 10 L42 10 L30 20 L15 18 L10 40 L25 45 L25 90 L75 90 L75 45 L90 40 L85 18 L70 20 L58 10 L50 10 Z"
        fill={color}
        stroke="white"
        strokeWidth="1.5"
        strokeOpacity="0.3"
      />
      {/* V-neck collar */}
      <path
        d="M42 10 L50 22 L58 10"
        fill="none"
        stroke="white"
        strokeWidth="1.5"
        strokeOpacity="0.3"
      />
    </svg>
  );
}

export default Jersey;
