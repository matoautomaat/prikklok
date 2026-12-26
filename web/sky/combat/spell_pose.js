// How your body moves with each spell. A file with spells puts its own movement in here while it loads; view_pose.js plays it.
//   POSE[id] = (row, a, t, { smooth, clamp, mix, breathe, after }) => {}
// row: the numbers of view_pose.js: [0, blade yaw, blade pitch, right arm yaw, up, stretched, chest turn, forward, sideways,
//      weight right-left, down, forward, LEFT arm yaw, up, stretched]. yaw + = to your left. Angles in radians, metres.
// a = hero.action {t, contact, duration, kind, charge, pulses, rank}; t = its time in seconds, smooth between two steps.
// BONES[id] = (bones, a, t, w, { turn, align, smooth, clamp, X, Y, Z }) => {} : last hand on the bones themselves, w = how much.
// LASTING = [(F, row, t, dt) => {}] : for a spell that stays on you when your hands are free (row only, small changes).
// KNEEL: fight -> 0..1, how far you are down on your right knee.
export const POSE = {}, BONES = {}, LASTING = [], KNEEL = new WeakMap();
