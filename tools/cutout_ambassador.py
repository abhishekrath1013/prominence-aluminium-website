"""Cut the Contact section's ambassador (assets/media/ambassador.webp) out of the original studio photo.

    python tools/cutout_ambassador.py <photo 6005.tif> [out.webp]

The photo was shot on pure white (255), so the matte is solved at the photo's own resolution instead of being guessed:
a pixel at the edge is part figure, part white, and how much white shows through is read from how far it is between white
and the colour of the figure next to it. That keeps single strands of hair, and taking the white back out of their colour
leaves no pale fringe or blobs on the dark section. The result is scaled down once, with its colour weighted by its
transparency (so no white bleeds back in), then lightly sharpened.
"""
import sys

import cv2
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

# where the section's picture sits on the photo (photo pixels), and its size
X0, Y0, STEP = 636.45, 1120.42, 2.022392  # photo pixels per output pixel
OUT_W, OUT_H = 2192, 3270
PAD = 8
HEAD_END = 1560  # photo rows (inside the crop) above this are head: hair needs a far wider soft edge than cloth or skin

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else "src/assets/media/ambassador.webp"

x0, y0 = int(X0) - PAD, int(Y0) - PAD
x1, y1 = int(X0 + OUT_W * STEP) + PAD, int(Y0 + OUT_H * STEP) + PAD
im = np.array(Image.open(src).convert("RGB").crop((x0, y0, x1, y1))).astype(np.float32)
H, W = im.shape[:2]
lo = im.min(axis=2)
lum = im @ np.array([0.299, 0.587, 0.114], np.float32)

disk = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))

# 1. the background. Retouching left a faint haze around the figure, so what is joined to the edge of the picture counts from a
#    slightly lower white than an enclosed gap, which must be untouched white and large enough not to be a glint
def components(mask):
    n, lab, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=4)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    return lab, stats, edge[edge > 0]


floor = np.where(np.arange(H) < HEAD_END, 232, 249)[:, None]  # below the head, higher: the watch is nearly white too
lab, _, edge = components(lo >= floor)
outer = np.isin(lab, edge)
lab, stats, _ = components(lo >= 252)
keep = stats[:, cv2.CC_STAT_AREA] > np.where(stats[:, cv2.CC_STAT_TOP] < HEAD_END, 40, 1200)
keep[0] = False
bg = outer | keep[lab]
# pale gaps among the outer strands of hair are background too (only close to the outline: never an eye or a glint inside)
hair_dark = (~bg) & (lum < 95)
hair_dark[HEAD_END + 200 :] = False
near_dark = cv2.distanceTransform((~hair_dark).astype(np.uint8), cv2.DIST_L2, 5) < 45
near_out = cv2.distanceTransform((~outer).astype(np.uint8), cv2.DIST_L2, 5) < 48
gaps = (lo >= 208) & (im.max(axis=2) - lo < 40) & near_dark & near_out
gaps[HEAD_END:] = False
bg |= gaps
to_bg = cv2.distanceTransform((~bg).astype(np.uint8), cv2.DIST_L2, 5)  # how deep inside the outline each pixel is


def nearest_colour(mask):
    """for every pixel, the colour of the closest pixel in the mask, averaged a little so it has no streaks"""
    _, labels = cv2.distanceTransformWithLabels((~mask).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    seeds = im[mask]  # in the same row-major order as the labels
    f = seeds[np.clip(labels - 1, 0, len(seeds) - 1)]
    return cv2.GaussianBlur(f, (0, 0), 2.5)


def solve(f):
    """alpha of figure colour f over white, read from the channels that differ most from white"""
    den = 255.0 - f
    w = np.clip(den - 12, 0, None) ** 2
    return np.clip(((255.0 - im) / np.maximum(den, 12) * w).sum(2) / np.maximum(w.sum(2), 1e-3), 0, 1)


# 2. cloth and skin: a crisp edge a few pixels wide
solid = (~bg) & (to_bg > 5)
f_body = nearest_colour(solid)
a_body = np.where(to_bg > 6, 1.0, solve(f_body))
a_body = np.clip((a_body - 0.1) / 0.84, 0, 1)
a_body[bg] = 0

# 3. hair: strands reach far into the white, and gaps of white reach far into the hair. Its colour is taken from the dark
#    hair next to it, and everything within reach of white is solved against that colour
dark = cv2.erode(hair_dark.astype(np.uint8), disk(3)).astype(bool)
f_hair = nearest_colour(dark)
# solved for every pixel, so the faintest strands survive out in the white; the haze itself falls under the cut
a_hair = np.clip((solve(f_hair) * 1.08 - 0.085) / 0.87, 0, 1)
fade = np.clip((to_bg - 14) / 12, 0, 1)  # deeper than this the hair is solid, highlights and all
# along the crown, anything much paler than the hair beside it is leftover white, not a highlight: it never turns solid
LUMA = np.array([0.299, 0.587, 0.114], np.float32)
f_lum = f_hair @ LUMA
crown = np.clip((500 - np.arange(H, dtype=np.float32)) / 60, 0, 1)[:, None]
rim = np.clip((60 - cv2.distanceTransform((~outer).astype(np.uint8), cv2.DIST_L2, 5)) / 20, 0, 1) * crown
pale = np.clip((lum - f_lum - 28) / 36, 0, 1) * rim
a_hair = a_hair + (1 - a_hair) * fade * (1 - pale)

# which edge is hair: the nearest solid figure is dark hair-coloured, in the head, and close to it
to_dark = cv2.distanceTransform((~dark).astype(np.uint8), cv2.DIST_L2, 5)
hairness = ((to_dark < 55) & (f_body @ np.array([0.299, 0.587, 0.114], np.float32) < 125)).astype(np.float32)
# above the ears nothing but hair meets the white, even where the pixel nearest the edge is pale
above_ears = np.clip((470 - np.arange(H, dtype=np.float32)) / 60, 0, 1)[:, None]
hairness = np.maximum(hairness, (to_dark < 55) * above_ears)
rows = np.clip((HEAD_END - np.arange(H, dtype=np.float32)) / 120, 0, 1)[:, None]
hairness = cv2.GaussianBlur(hairness, (0, 0), 6) * rows

alpha = a_body * (1 - hairness) + a_hair * hairness
# nothing may float far from the figure
body = cv2.dilate(cv2.erode((alpha > 0.6).astype(np.uint8), disk(4)), disk(4))
reach = cv2.distanceTransform(1 - body, cv2.DIST_L2, 5)
alpha *= np.clip((70 - reach) / 20, 0, 1)

# 4. take the white back out of the soft pixels' colour; where they are almost clear, use the neighbouring figure colour
f_edge = f_body * (1 - hairness[..., None]) + f_hair * hairness[..., None]
a3 = np.maximum(alpha, 1e-3)[..., None]
unmixed = np.clip((im - (1 - a3) * 255.0) / a3, 0, 255)
trust = np.clip((alpha - 0.15) / 0.5, 0, 1)[..., None]
col = unmixed * trust + f_edge * (1 - trust)
col = np.where(alpha[..., None] >= 0.995, im, np.minimum(col, np.maximum(f_edge * 1.35 + 14, im * alpha[..., None])))

# and what remains along the crown takes no more light than the hair around it
ceiling = f_lum * 1.25 + 12
dim = np.minimum(1.0, ceiling / np.maximum(col @ LUMA, 1e-3))
col *= (1 - rim * hairness * (1 - dim))[..., None]

# cloth and skin edges take no more light than the figure just inside them (the white set wraps a pale rim round them)
rim_body = np.clip((11 - to_bg) / 4, 0, 1) * (1 - hairness)
dim = np.minimum(1.0, (f_body @ LUMA * 1.06 + 6) / np.maximum(col @ LUMA, 1e-3))
col *= (1 - rim_body * (1 - dim))[..., None]

# on skin and suede the rim can be wider and greyer than that: where an edge has lost the warmth of what is just inside it,
# it takes that colour
f_deep = nearest_colour(to_bg > 18)
warm = lambda c: c[..., 0] - c[..., 2]
greyed = np.clip((warm(f_deep) * 0.75 - warm(col)) / 14, 0, 1) * np.clip((warm(f_deep) - 35) / 15, 0, 1)
greyed *= np.clip((col @ LUMA - f_deep @ LUMA + 4) / 12, 0, 1) * np.clip((20 - to_bg) / 6, 0, 1) * (1 - hairness)
greyed *= np.clip((np.arange(H, dtype=np.float32) - 700) / 100, 0, 1)[:, None]  # below the ears only
col += (f_deep - col) * greyed[..., None]

# 5. one scale down, colour premultiplied by alpha, then a light sharpen
box = (X0 - x0, Y0 - y0, X0 - x0 + OUT_W * STEP, Y0 - y0 + OUT_H * STEP)
down = lambda a: np.array(Image.fromarray(a.astype(np.float32), "F").resize((OUT_W, OUT_H), Image.LANCZOS, box=box))
a_out = np.clip(down(alpha), 0, 1)
pre = np.dstack([down(col[..., c] * alpha) for c in range(3)])
rgb = np.clip(pre / np.maximum(a_out, 1e-3)[..., None], 0, 255)
blur = cv2.GaussianBlur(pre, (0, 0), 0.9) / np.maximum(cv2.GaussianBlur(a_out, (0, 0), 0.9), 1e-3)[..., None]
inner = cv2.erode((a_out > 0.98).astype(np.uint8), disk(2)).astype(np.float32)[..., None]
rgb = np.clip(rgb + 0.55 * (rgb - blur) * inner, 0, 255)
a_out[a_out < 0.012] = 0

rgba = np.dstack([rgb, a_out * 255]).round().astype(np.uint8)
Image.fromarray(rgba, "RGBA").save(out, quality=96, alpha_quality=100, method=6)
print(out, rgba.shape)
