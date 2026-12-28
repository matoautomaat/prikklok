// The numbers with which a recording says "a friend beat this one" (rt_shared.js). They stand where a spell can stand and are none.
export const FELL = 112, FELL_MOST = 16;
export const fellOf = skill => (Number.isInteger(skill) && skill >= FELL && skill < FELL + FELL_MOST ? skill - FELL : -1);
