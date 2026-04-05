// Points formatting utilities — will be implemented in a future prompt
export function formatPoints(points) {
  if (points === null || points === undefined) return '0';
  return String(points);
}
