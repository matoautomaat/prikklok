# Our own painter for 3D bodies

Paints a bare shape (points, normals, UV) without any paid tool. Needs Blender for the bake and Python with numpy, scipy, PIL.

1. `python bare.py body.glb bare.npz bare.glb` takes the old picture off.
2. `blender -b -P bake.py -- body.glb bake.npz 1024 16` measures hollows, edges and thickness.
3. Say which stuff is where: a few seeds per stuff in `parts.py` (example: `demon.py`), check with `sight.py`.
4. Paint with `stuffs.py` (skin, bronze, leather, iron, horn, tooth, lava) on `paint.py` (strokes, veins, curls, rivets, stitches, wear). Smallest example: `hound.py`.
5. `node view.cjs out.jpg morning 0,2.6 0,0,1.04 a.glb b.glb` shows it in the game's own light.

The examples expect their shapes in `out/`; those are not in the project. Scans in `scans/`: ambientCG Rust004 (colour) and Leather026 (height), licence CC0, made smaller and grey.
