// Math.hypot is slow on every phone (it guards against numbers as large as the universe) and makes something new at every call. In what runs for every bone in every picture: this one.
export const hypot = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
