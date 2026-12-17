export function formatTime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function formatShortDate(date: string): string {
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (isoMatch) {
    const monthIdx = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const month = MONTHS[monthIdx] ?? isoMatch[2];
    return `${month} ${day}`;
  }
  return date.replace(/,\s*\d{4}$/, "");
}
