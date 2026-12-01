"""Rebuild draft/gremlin.js from the sketch: run from draft/gremlin-src with `python build.py`."""
import subprocess, sys, os
here = os.path.dirname(os.path.abspath(__file__))
os.chdir(here)
raw = subprocess.run([sys.executable, 'clean.py'], capture_output=True, text=True, check=True).stdout
down, up = [part.strip('\n').rstrip(',') for part in raw.split('---')]
poses = subprocess.run([sys.executable, 'poses.py'], capture_output=True, text=True, check=True).stdout.strip()
t = open('gremlin.template.js', encoding='utf-8').read().replace('/*POSES*/', poses)
open(os.path.join('..', 'gremlin.js'), 'w', encoding='utf-8').write(t.replace('/*MAP*/', down).replace('/*MAP_HOOD*/', up))
print('wrote ../gremlin.js')
