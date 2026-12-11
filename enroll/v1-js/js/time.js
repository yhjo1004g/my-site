export const toMinutes = (time) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export const isOverlap = (a, b) =>
  a.day === b.day &&
  toMinutes(a.start) < toMinutes(b.end) &&
  toMinutes(b.start) < toMinutes(a.end);

export const byStart = (a, b) => toMinutes(a.start) - toMinutes(b.start);