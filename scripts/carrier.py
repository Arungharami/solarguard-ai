"""Rebuild the 3.3 V classroom harness board. Connector pin order is part of this design."""
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'hardware'/'SG-Bridge.kicad_pcb'
parts=['''(kicad_pcb (version 20240108) (generator "sgbridge")
(general (thickness 1.6)) (paper "A4")
(layers (0 "F.Cu" signal) (31 "B.Cu" signal) (36 "B.SilkS" user "b.silkscreen") (37 "F.SilkS" user "f.silkscreen") (44 "Edge.Cuts" user))
(setup (pad_to_mask_clearance 0))
(gr_rect (start 100 80)(end 140 102)(stroke(width 0.1)(type default))(fill none)(layer "Edge.Cuts"))''']
signals=['3V3','GND','SDA','SCL']
def label(s,x,y):
 parts.append(f'(gr_text "{s}" (at {x} {y}) (layer "F.SilkS")(effects(font(size 1 1)(thickness 0.16))))')
label('SG BRIDGE   /   R1',120,82)
label('3V3 ONLY',120,100)
for i,name in enumerate(signals,1):
 parts.append(f'(net {i} "{name}")')
 y=86.19+(i-1)*2.54
 label(name,110,y)
 layer="F.Cu" if i<3 else "B.Cu"
 parts.append(f'(segment(start 105 {y})(end 135 {y})(width 0.45)(layer "{layer}")(net {i}))')
for ref,x in [('J1',105),('J2',135)]:
 parts.append(f'''(footprint "SG:1x04" (layer "F.Cu")(at {x} 86.19)
 (property "Reference" "{ref}" (at 0 -2.8)(layer "F.SilkS")(effects(font(size 1 1)(thickness 0.16))))
 (property "Value" "PinHeader_1x04" (at 0 10.5)(layer "F.Fab") hide (effects(font(size 1 1)(thickness 0.15))))
 (attr through_hole)
 (fp_rect (start -1.4 -1.4)(end 1.4 9.02)(stroke(width 0.16)(type default))(fill none)(layer "F.SilkS"))''')
 for i,name in enumerate(signals,1):
  shape='rect' if i==1 else 'circle'
  parts.append(f'(pad "{i}" thru_hole {shape} (at 0 {(i-1)*2.54})(size 1.8 1.8)(drill 1)(layers "*.Cu" "*.Mask")(net {i} "{name}"))')
 parts.append(')')
p.write_text('\n'.join(parts)+')\n')
lib=p.parent/'SG.pretty'
lib.mkdir(exist_ok=True)
(p.parent/'fp-lib-table').write_text('(fp_lib_table (version 7) (lib (name "SG")(type "KiCad")(uri "${KIPRJMOD}/SG.pretty")(options "")(descr "SG Bridge")))\n')
import re
fp='\n'.join(parts[-6:])
fp=fp.replace('"SG:1x04"', '"1x04" (version 20240108) (generator "sgbridge")').replace('(at 135 86.19)','').replace('"J2"','"REF**"')
fp=re.sub(r'\(net \d ".*?"\)','',fp)
(lib/'1x04.kicad_mod').write_text(fp+'\n')
