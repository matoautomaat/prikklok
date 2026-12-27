// WOLKENTUIN: a speech balloon never lies over the small map and the quest line under it. Pure, no page needed.
//   clearOf(x, y, half, tall, line, W, sy) -> { x, y, tail }     x: middle, y: underside of the balloon; line: { right, bottom } of the quest line or null; sy: where the head is
//   It goes below the line when it still hangs over the head there, else to the right of it, else below all the same. tail: how far its point must stand from the middle
export function clearOf(x, y, half, tall, line, W, sy) {
  if (!line || x - half >= line.right || y - tall >= line.bottom) return { x, y, tail: 0 };
  const under = line.bottom + 6 + tall, side = line.right + 6 + half; if (under > sy + 6 && side + half <= W - 8) return { x: side, y, tail: Math.max(18 - half, x - side) };
  return { x, y: under, tail: 0 };
}
