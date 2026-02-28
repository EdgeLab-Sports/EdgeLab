export function formatAest(dt: Date | null) {
  if (!dt) return "TBA";
  return new Intl.DateTimeFormat("en-AU", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(dt);
}
