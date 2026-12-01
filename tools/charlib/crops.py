"""crops.py IN.png OUT.jpg x0,y0,x1,y1[:scale] ...  -> side-by-side crops (each scaled by scale, default 1), labelled with coords, grid every 50px"""
import sys
from PIL import Image, ImageDraw
im = Image.open(sys.argv[1]).convert('RGBA')
bg = Image.new('RGBA', im.size, (255,255,255,255)); im = Image.alpha_composite(bg, im).convert('RGB')
tiles = []
for spec in sys.argv[3:]:
    box, _, sc = spec.partition(':'); sc = float(sc or 1)
    x0, y0, x1, y1 = map(int, box.split(','))
    c = im.crop((x0, y0, x1, y1)).resize((int((x1-x0)*sc), int((y1-y0)*sc)), Image.LANCZOS)
    d = ImageDraw.Draw(c)
    for gx in range((x0//50+1)*50, x1, 50):
        X = (gx-x0)*sc; d.line([(X,0),(X,6)], fill=(0,160,255)); d.text((X+1,7), str(gx), fill=(0,120,255))
    for gy in range((y0//50+1)*50, y1, 50):
        Y = (gy-y0)*sc; d.line([(0,Y),(6,Y)], fill=(0,160,255)); d.text((7,Y-5), str(gy), fill=(0,120,255))
    tiles.append(c)
W = sum(t.width for t in tiles) + 6*(len(tiles)-1); H = max(t.height for t in tiles)
out = Image.new('RGB', (W, H), (60,60,60)); x = 0
for t in tiles: out.paste(t, (x, 0)); x += t.width + 6
out.save(sys.argv[2], quality=88); print(out.size)
