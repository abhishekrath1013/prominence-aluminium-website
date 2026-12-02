"""Cut a studio photo of the ambassador (shot on pure white) out of its background.

    python tools/cutout_srk.py <photo.tif> <scale-to-width-px> <out.png>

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

im = np.array(Image.open(src).convert("RGB"))
h = round(im.shape[0] * width / im.shape[1])
im = cv2.resize(im, (width, h), interpolation=cv2.INTER_AREA).astype(np.float32)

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
big[1:] = stats[1:, cv2.CC_STAT_AREA] > 30
bg |= big[lab]
fg_hard = ~bg

k = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
definite = cv2.erode(fg_hard.astype(np.uint8), k(3)).astype(bool)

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
near = cv2.dilate(fg_hard.astype(np.uint8), k(2)).astype(bool)  # only just around the figure
alpha = np.where(definite, 1.0, np.where(near & band_ok, a_band, 0.0))
alpha = np.where(bg & ~near, 0.0, alpha)
alpha = np.clip((alpha - 0.04) / 0.92, 0, 1)

# colour of the soft edge: the nearest solid colour of the figure (the halo of white around fine hair would otherwise show as a
# light fringe); the solid part keeps the photo's own colour
col = np.where(alpha[..., None] >= 0.999, im, F)
rgba = np.dstack([col, alpha * 255]).astype(np.uint8)
Image.fromarray(rgba, "RGBA").save(out)
print(out, rgba.shape)
