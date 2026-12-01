import sys, subprocess, numpy as np
from PIL import Image, ImageDraw
vid, out, cols, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
frames = [int(x) for x in sys.argv[5].split(',')]
h = w * 9 // 16
ims = []
for f in frames:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', vid, '-vf', f'select=eq(n\\,{f}),scale={w}:{h}', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    im = Image.frombytes('RGB', (w, h), raw) if len(raw) == w * h * 3 else Image.new('RGB', (w, h), 'black')
    ImageDraw.Draw(im).text((3, 2), f'{f} {f/30:.2f}s', fill='red'); ims.append(im)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w, rows * h), 'white')
for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * w, (i // cols) * h))
sheet.save(out, quality=82); print(out, sheet.size)
