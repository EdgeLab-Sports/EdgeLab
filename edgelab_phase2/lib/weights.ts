export function seasonWeight(year: number, currentYear: number): number {
  const d = currentYear - year;
  if (d <= 0) return 0.40;
  if (d === 1) return 0.25;
  if (d === 2) return 0.20;
  if (d === 3) return 0.10;
  if (d === 4) return 0.05;
  return 0.0;
}
