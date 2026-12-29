// tiny layout helper: each line is a list of [x, text] (left) or [x, text, 'r'] (right aligned at x)
export const W = (s, h=9) => s.length * h * 0.5;
export function page(lines, { h = 9, pitch = 16, top = 760 } = {}) {
  let y = top; const items = [];
  for (const l of lines) { if (typeof l === 'number') { y -= l; continue; } for (const [x, s, a] of l) items.push({ str: s, x: a === 'r' ? x - W(s, h) : x, y, w: W(s, h), h }); y -= pitch; }
  return { items };
}
export const R = (x, s) => [x, s, 'r'];
