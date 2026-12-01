"""Defringe a white-matted RGBA cutout: interior (alpha>=240) -> opaque, unpremultiplied against white;
soft edge (alpha<240) takes the colour of the nearest opaque pixel (removes the light halo); alpha eroded by 1 px.
usage: defringe.py IN.png OUT.png"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, grey_erosion
a = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)
rgb, al = a[..., :3], a[..., 3] / 255.0
op = al >= 240 / 255
un = np.clip((rgb - (1 - al[..., None]) * 255) / np.maximum(al[..., None], 1e-3), 0, 255)
rgb2 = np.where(op[..., None], un, rgb)
_, (iy, ix) = distance_transform_edt(~op, return_indices=True)
soft = (al > 0) & ~op
rgb2[soft] = rgb2[iy[soft], ix[soft]]
al2 = np.where(op, 1.0, al)
al2 = np.minimum(al2, grey_erosion(al2, size=(3, 3)))
out = np.dstack([rgb2, al2 * 255]).round().clip(0, 255).astype(np.uint8)
Image.fromarray(out, 'RGBA').save(sys.argv[2], optimize=False, compress_level=6)
lum = rgb2 @ [0.299, 0.587, 0.114]; s2 = (al2 > 8 / 255) & (al2 < 0.5)
print(sys.argv[2], 'soft edge luma after %.0f' % lum[s2].mean())
