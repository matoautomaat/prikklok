const A = g.resto.at, V = (x, z, h) => cam => { cam.fov = 46; cam.updateProjectionMatrix(); cam.position.set(A.x + x, A.y + h, A.z + z); cam.up.set(0, 0, -1); cam.lookAt(A.x + x, A.y, A.z + z); cam.up.set(0, 1, 0); cam.updateMatrixWorld(true); }; window.V = V; g.G.lens = V(-2, 2, 56); await nap(2500);
return Object.keys(g.resto.P).join() + ' miss ' + g.resto.missing.join();
