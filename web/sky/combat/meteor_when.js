// When the rocks of Meteor Rain (8) land. A file of its own without imports: the thread that makes the sounds reads it too, and needs no list of files for it.
export const ROCKS = rank => 3 + rank; // Meteor Rain: so many small ones, and when they land, in seconds from the cast. Picture and sound read the same list.
export const LANDS = rank => Array.from({ length: ROCKS(rank) }, (_, i) => .74 + i * .46 / (ROCKS(rank) - 1));
