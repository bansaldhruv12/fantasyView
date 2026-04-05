import { cn } from "@/lib/utils";

interface PointsBadgeProps {
  label: string;
  points: number;
  variant?: "bat" | "bowl" | "field" | "motm" | "sub";
}

const VARIANT_CLASSES: Record<string, string> = {
  "bat-positive": "bg-green-500/20 text-green-400",
  "bat-negative": "bg-red-500/20 text-red-400",
  bowl: "bg-blue-500/20 text-blue-400",
  field: "bg-purple-500/20 text-purple-400",
  motm: "bg-primary text-primary-foreground",
  sub: "bg-gray-500/20 text-gray-400",
};

export function PointsBadge({ label, points, variant = "sub" }: PointsBadgeProps) {
  if (points === 0) return null;

  let colorKey: string;
  if (variant === "bat") {
    colorKey = points > 0 ? "bat-positive" : "bat-negative";
  } else {
    colorKey = variant;
  }

  const classes = VARIANT_CLASSES[colorKey] || VARIANT_CLASSES.sub;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        classes
      )}
    >
      {label}
      <span className="font-bold">
        {points > 0 ? `+${points}` : points}
      </span>
    </span>
  );
}
