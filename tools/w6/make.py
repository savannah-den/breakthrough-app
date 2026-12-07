#!/usr/bin/env python3
"""Writes the Week 6 tool canvases into src/canvases/. Then run tools/import_canvas.py."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common, fwp, exit as ex, ladder, reframe
for mod, name in [(fwp, 'forwhatpurpose'), (ex, 'exitoverthinking'), (ladder, 'thoughtladder'), (reframe, 'reframegen')]:
    out = os.path.join(common.ROOT, 'src/canvases', name + '.dc.html')
    open(out, 'w', encoding='utf-8').write(mod.build())
    print('wrote', out)
