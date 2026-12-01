"""composite.py BASE.png OUT.png PATCH_PREFIX ... : alpha-composite face_patch patches (PREFIX.png + PREFIX.json x,y) onto BASE.
BASE may be RGB (white bg) or RGBA; output keeps BASE's mode."""
import sys, json
from PIL import Image
base = Image.open(sys.argv[1]); mode = base.mode
im = base.convert('RGBA')
for pre in sys.argv[3:]:
    j = json.load(open(pre + '.json')); p = Image.open(pre + '.png').convert('RGBA')
    if mode == 'RGBA':
        # keep base alpha: blend colour only where base is opaque
        reg = im.crop((j['x'], j['y'], j['x'] + p.width, j['y'] + p.height))
        a0 = reg.getchannel('A')
        rgb = Image.alpha_composite(reg, p); rgb.putalpha(a0)
        im.paste(rgb, (j['x'], j['y']))
    else:
        im.alpha_composite(p, (j['x'], j['y']))
im = im if mode == 'RGBA' else im.convert('RGB')
im.save(sys.argv[2]); print('saved', sys.argv[2], im.size, im.mode)
