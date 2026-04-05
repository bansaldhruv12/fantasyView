const variantStyles = {
  bat: (pts) =>
    pts > 0
      ? 'bg-green-900 text-green-300'
      : 'bg-red-900 text-red-300',
  bowl: () => 'bg-blue-900 text-blue-300',
  field: () => 'bg-purple-900 text-purple-300',
  motm: () => 'bg-ipl-gold text-black font-bold',
  sub: () => 'bg-gray-700 text-gray-300',
};

function PointsBadge({ label, points, variant = 'bat' }) {
  if (points === 0) return null;

  const getStyle = variantStyles[variant] || variantStyles.bat;
  const style = typeof getStyle === 'function' ? getStyle(points) : getStyle;
  const prefix = points > 0 ? '+' : '';

  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full inline-block ${style}`}>
      {prefix}{points} {label}
    </span>
  );
}

export default PointsBadge;
