#!/usr/bin/env python3
"""Writes the Week 7 tool canvases into src/canvases/. Then run tools/import_canvas.py."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import toward, flip
ROOT = os.path.dirname(os.path.dirname(HERE))
for mod, name in [(toward, 'towardaway'), (flip, 'flipside')]:
    out = os.path.join(ROOT, 'src/canvases', name + '.dc.html')
    open(out, 'w', encoding='utf-8').write(mod.build())
    print('wrote', out)
