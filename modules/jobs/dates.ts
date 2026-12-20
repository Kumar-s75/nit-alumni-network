export function indiaDay(now = new Date(), days = 0) {
  return new Date(now.getTime() + 19800000 + days * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function validDeadline(value: string, now = new Date()) {
  const d = new Date(value + "T00:00:00Z");
  return (
    Number.isFinite(d.valueOf()) &&
    d.toISOString().slice(0, 10) === value &&
    value >= indiaDay(now) &&
    value <= indiaDay(now, 180)
  );
}
