"""qa_sheet.py POSE_DIR BASE_EXPR --face x0,y0,x1,y1 --exprs a,b,c [--col 300] [--view OUT_small.jpg]
Writes POSE_DIR/qa_sheet.jpg: row 1 = full sprites (base_cut, base_cut+patch) over #EA9A20, row 2 = face close-ups, labelled."""
import argparse, json, os
from PIL import Image, ImageDraw
ap = argparse.ArgumentParser(); ap.add_argument('pose'); ap.add_argument('base_expr')
ap.add_argument('--face', required=True); ap.add_argument('--exprs', required=True)
ap.add_argument('--col', type=int, default=300); ap.add_argument('--view', default=None)
a = ap.parse_args()
base = Image.open(os.path.join(a.pose, 'base_cut.png')).convert('RGBA')
ORANGE = (0xEA, 0x9A, 0x20, 255)
def over(im):
    bg = Image.new('RGBA', im.size, ORANGE); return Image.alpha_composite(bg, im).convert('RGB')
sprites = [(a.base_expr + ' (base)', base)]
for e in a.exprs.split(','):
    j = json.load(open(os.path.join(a.pose, 'patches', e + '.json')))
    p = Image.open(os.path.join(a.pose, 'patches', e + '.png')).convert('RGBA')
    im = base.copy(); reg = im.crop((j['x'], j['y'], j['x'] + p.width, j['y'] + p.height)); a0 = reg.getchannel('A')
    reg = Image.alpha_composite(reg, p); reg.putalpha(a0); im.paste(reg, (j['x'], j['y'])); sprites.append((e, im))
fx0, fy0, fx1, fy1 = map(int, a.face.split(','))
col = a.col; sh = int(base.height * col / base.width); fh = int((fy1 - fy0) * col / (fx1 - fx0))
sheet = Image.new('RGB', (col * len(sprites), sh + fh + 28), (30, 30, 30)); d = ImageDraw.Draw(sheet)
for i, (name, im) in enumerate(sprites):
    o = over(im)
    sheet.paste(o.resize((col, sh), Image.LANCZOS), (i * col, 0))
    sheet.paste(o.crop((fx0, fy0, fx1, fy1)).resize((col, fh), Image.LANCZOS), (i * col, sh + 28))
    d.rectangle([i * col, sh, i * col + col - 1, sh + 27], fill=(30, 30, 30)); d.text((i * col + 8, sh + 8), name, fill=(255, 255, 255))
    d.line([(i * col, 0), (i * col, sheet.height)], fill=(30, 30, 30), width=2)
sheet.save(os.path.join(a.pose, 'qa_sheet.jpg'), quality=88); print('qa_sheet', sheet.size)
if a.view:
    s = 1000 / max(sheet.size); sheet.resize((int(sheet.width * s), int(sheet.height * s)), Image.LANCZOS).save(a.view, quality=85)
