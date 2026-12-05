"""Cut a studio photo of the ambassador (shot on pure white) out of its background.

    python tools/cutout_srk.py <photo.tif> <scale-to-width-px> <out.png> [head-fraction]

The photo is scaled to the width given, the white background is removed, and the edge is solved for real transparency
(alpha = how much white shows through, colour = what is left once that white is taken away), so hair and sleeves have no
white fringe. Only the cut-out is written: placing and cropping it is done by the caller (see the build notes in the commit).
"""
import sys
import cv2
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
src, width, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
head_frac = float(sys.argv[4]) if len(sys.argv) > 4 else 0.3  # the top of the figure (hair, face) is cleaned up harder

im = np.array(Image.open(src).convert("RGB"))
h = round(im.shape[0] * width / im.shape[1])
im = cv2.resize(im, (width, h), interpolation=cv2.INTER_AREA).astype(np.float32)

# every distance below was tuned on a photo about 1575 px wide: scale them with the width asked for
S = max(1.0, width / 1575)
px = lambda n: max(1, round(n * S))

minc = im.min(axis=2)
# the background is white plus a soft haze around the figure (retouching halo): anything light that is joined to the edge of the
# photo, and the white gaps that are not (between strands of hair); small bright glints on skin and the watch are kept
haze = (minc >= 205).astype(np.uint8)
n, lab = cv2.connectedComponents(haze, connectivity=4)
edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
bg = np.isin(lab, edge[edge > 0])
white = (minc >= 234).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(white, connectivity=4)
big = np.zeros(n, bool)
# below the head a real gap (between an arm and the body) is large: a small white patch there is a glint on a nail or the watch
in_head = stats[1:, cv2.CC_STAT_TOP] < im.shape[0] * 0.3
big[1:] = stats[1:, cv2.CC_STAT_AREA] > np.where(in_head, 30, 400) * S * S
bg |= big[lab]
fg_hard = ~bg

k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
definite = cv2.erode(fg_hard.astype(np.uint8), k(px(3))).astype(bool)

# colour of the nearest definite-foreground pixel, for every pixel
seeds = np.where(definite.ravel())[0]
dist_src = np.where(definite, 0, 255).astype(np.uint8)
_, labels = cv2.distanceTransformWithLabels(dist_src, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
flat = im.reshape(-1, 3)
F = flat[seeds][np.clip(labels.ravel() - 1, 0, len(seeds) - 1)].reshape(im.shape)

# alpha in the band: how much of the white is covered, from the channel that differs most from white
den = 255.0 - F
num = 255.0 - im
a_c = np.where(den > 25, num / np.maximum(den, 1), 0)
w = np.clip(den - 25, 0, None)
a_band = np.clip((a_c * w).sum(2) / np.maximum(w.sum(2), 1e-3), 0, 1)
band_ok = w.sum(2) > 1e-3
near = cv2.dilate(fg_hard.astype(np.uint8), k(px(2))).astype(bool)  # only just around the figure
alpha = np.where(definite, 1.0, np.where(near & band_ok, a_band, 0.0))
alpha = np.where(bg & ~near, 0.0, alpha)
alpha = np.clip((alpha - 0.04) / 0.92, 0, 1)

# Pale, colourless specks around the hair: strands of hair against white leave a light haze that is neither the background (it is
# darker than white) nor part of him. Near the outline and in the head area, anything light and grey (no colour in it, unlike skin,
# the jacket or the shirt) is background.
ys_fg = np.where(fg_hard.any(1))[0]
top, bottom = ys_fg.min(), ys_fg.max()
head = np.zeros(bg.shape, bool)
head[: int(top + head_frac * (bottom - top))] = True
d_bg = cv2.distanceTransform((~bg).astype(np.uint8), cv2.DIST_L2, 5)  # distance from the background, for every foreground pixel
sat = im.max(2) - im.min(2)
speck = head & (d_bg < 22 * S) & (minc > 120) & (sat < 34)
speck = cv2.dilate(speck.astype(np.uint8), k(px(1))).astype(bool) & head & (d_bg < 24 * S)
# over the whole head and neck (down to the collar) only the near-white specks go, so lit skin at the edge of the face stays
lower = np.zeros(bg.shape, bool)
lower[: int(top + 2.2 * head_frac * (bottom - top))] = True
white_speck = lower & (d_bg < 20 * S) & (minc > 190) & (sat < 28)
speck |= cv2.dilate(white_speck.astype(np.uint8), k(px(1))).astype(bool) & lower & (d_bg < 22 * S)
alpha = np.where(speck, 0.0, alpha)
# drop little islands of alpha left floating outside the figure
solid = (alpha > 0.5).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
keep = np.zeros(n, bool)
keep[1:] = stats[1:, cv2.CC_STAT_AREA] > 400 * S * S
island = ~keep[lab] & (cv2.dilate(solid, k(px(3))).astype(bool))
alpha = np.where(island, 0.0, alpha)
alpha = cv2.GaussianBlur(alpha.astype(np.float32), (0, 0), 0.7 * min(S, 1.2))  # soften the cut edge a hair, so it is not stair-stepped

# colour of the soft edge: the nearest solid colour of the figure (the halo of white around fine hair would otherwise show as a
# light fringe); the solid part keeps the photo's own colour
col = np.where(alpha[..., None] >= 0.999, im, F)
rgba = np.dstack([col, alpha * 255]).astype(np.uint8)
Image.fromarray(rgba, "RGBA").save(out)
print(out, rgba.shape)
