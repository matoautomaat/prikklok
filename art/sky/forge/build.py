"""FORGE, the part that runs in Blender: blender -b -P build.py -- <recipe.py> <work folder> [size] [samples] [fast]"""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE)]; sys.path += os.environ['FORGE_LIBS'].split(':'); sys.dont_write_bytecode = True
import importlib.util; from smithy import Smith
f, out, size, spp, fast = (sys.argv[sys.argv.index('--')+1:]+['1024', '16', '0'])[:5]; m = importlib.util.module_from_spec(q := importlib.util.spec_from_file_location('recipe', f)); q.loader.exec_module(m)
s = Smith(getattr(m, 'SEED', 1), getattr(m, 'CELL', .0045), fast == '1'); m.shape(s); s.finish(out, int(size), int(spp)); print('BUILT', flush=True)
