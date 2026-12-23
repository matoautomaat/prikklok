import sys, os, importlib
H = os.path.dirname(os.path.abspath(__file__)); G = '/home/user/prikklok-giants/art/sky/beasts'
sys.path[:0] = [H+'/py', G]; import kit; kit.ROOT = '/home/user/prikklok-giants'; name = sys.argv[1]; sys.argv = [name]+sys.argv[2:]; importlib.import_module(name)
