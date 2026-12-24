// The living stage. FIRST EMPTY VERSION: the calls are fixed, the picture comes from TREE. ready stays false, so a page keeps its old picture.
export function createStage() {
  return { ready: false, playing: null, enter() {}, leave() {}, figure() {}, show() { return false; }, again() {}, stop() {}, turn() {}, frame() {}, dispose() {} };
}
