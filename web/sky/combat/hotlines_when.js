// The beats of Hot Lines (60) in ticks, from its numbers in spells_more.js. A file of its own without imports: the thread that makes the sounds reads it too.
// over: the last stroke hangs · clench: the blade is home, the first line snaps · peak: the last and heaviest
export const beats = s => { const over = s.draw + s.strokes * s.each, clench = over + s.still; return { over, clench, peak: clench + (s.strokes - 1) * s.snap }; };
