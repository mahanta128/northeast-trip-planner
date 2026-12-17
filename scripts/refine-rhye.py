"""
Builds public/rhye/rhye-mascot-refined.png from public/rhye/rhye-mascot.png.
The original is left untouched. Run: python3 scripts/refine-rhye.py

1. Edge decontamination: the cutout's soft edge still carries the light
   background it was cut from (edge pixels average 192 luminance against
   119 inside), which shows as a pale halo on the hills. Edge pixels take
   the colour of the nearest solid body pixels instead; alpha is kept.
2. A slight alpha choke (about a third of a pixel) tightens the soft rim.
3. Rim light: a thin, cool highlight on the edges that face the bright sky
   behind RHYE (upper left), fading to nothing on the shadow side.
4. Colour temperature: a small shift toward the scene's cool, misty light.
"""
from PIL import Image, ImageFilter
import numpy as np

SRC = "public/rhye/rhye-mascot.png"
OUT = "public/rhye/rhye-mascot-refined.png"

im = Image.open(SRC).convert("RGBA")
a = np.array(im).astype(np.float64)
rgb, al = a[..., :3].copy(), a[..., 3].copy()
H, W = al.shape

# 1. Decontaminate: grow solid interior colours outward over the edge band.
solid = al >= 250
solid = np.array(Image.fromarray((solid * 255).astype("uint8")).filter(ImageFilter.MinFilter(3))) > 0
known = solid.copy()
fill = np.where(known[..., None], rgb, 0.0)
for _ in range(8):
    acc = np.zeros_like(fill); cnt = np.zeros((H, W))
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dx == 0 and dy == 0:
                continue
            sh_k = np.roll(np.roll(known, dy, 0), dx, 1)
            sh_f = np.roll(np.roll(fill, dy, 0), dx, 1)
            acc += sh_f * sh_k[..., None]; cnt += sh_k
    new = (~known) & (cnt > 0)
    fill[new] = acc[new] / cnt[new][:, None]
    known |= new
edge = (al < 250) & (al > 0)
# Blend: the more transparent the pixel, the more of the interior colour it takes.
t = np.clip(1 - al / 255.0, 0, 1)[..., None] ** 0.6
w = np.where(edge[..., None], np.clip(t * 1.6, 0, 1), 0)
rgb = rgb * (1 - w) + fill * w

# 2. Alpha choke.
al = np.clip((al - 24) * 255.0 / (255 - 24), 0, 255)

# 3. Rim light from the upper left.
alpha_img = Image.fromarray(al.astype("uint8"))
blur = np.array(alpha_img.filter(ImageFilter.GaussianBlur(1.6))).astype(np.float64)
gy, gx = np.gradient(blur)
mag = np.hypot(gx, gy) + 1e-6
nx, ny = -gx / mag, -gy / mag              # outward normal
L = np.array([-0.62, -0.78])                # toward the light: left and up
facing = np.clip(nx * L[0] + ny * L[1], 0, 1) ** 1.5
inner = np.array(alpha_img.filter(ImageFilter.MinFilter(5))).astype(np.float64) / 255.0
band = np.clip((al / 255.0) - inner, 0, 1)   # ~2px just inside the silhouette
band = np.array(Image.fromarray((band * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.7))).astype(np.float64) / 255.0
rim = (band * facing * 0.34)[..., None]
rim_col = np.array([236, 244, 246.0])
rgb = rgb * (1 - rim) + rim_col * rim

# 4. Slight cool shift toward the scene (the hills read blue-green grey).
rgb[..., 0] *= 0.982
rgb[..., 2] *= 1.012

out = np.dstack([np.clip(rgb, 0, 255), al]).round().astype("uint8")
Image.fromarray(out, "RGBA").save(OUT, optimize=True)
print("wrote", OUT)
