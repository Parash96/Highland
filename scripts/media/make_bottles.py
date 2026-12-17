#!/usr/bin/env python3
"""Cut out the six Highland bottles from the official ICTC photos (no AI, no upscaling).
Run: python3 scripts/media/make_bottles.py   (needs numpy, scipy, opencv, PIL)
"""
import json, os, sys
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
C = os.environ.get('HD_CANDIDATES', '/Users/parash/Developer/highland-group/assets/brand/hd-candidates/')  # untracked reference folder in the main checkout
OUT = os.path.join(ROOT, 'public/media/bottles/')
DBG = os.environ.get('DBG')  # scratch dir for previews
os.makedirs(OUT, exist_ok=True)

L03 = C + '03-challenger-gg-bandipur-redblack-virgin-lineup-1612x675-official-white-bg.jpg'
L04 = C + '04-yeti-gg-bandipur-jungekaji-lineup-1350x675-official-white-bg.jpg'
MONT = C + '05-portfolio-montage-1318x1639-official-transparent.png'
POST = C + '01-highlander-pure-white-poster-1531x862-official.jpg'

# slug: dict(src, box, bg, mirror (None|'L'|'R' = side to REBUILD), axis (full-image x), glass=[(y0,y1)] in crop rows)
B = {
 'bandipur':  dict(src=L03, box=(690,85,925,655), bg='white', mirror='R', axis=808.5),
 'gurkhas-guns': dict(src=L03, box=(445,55,700,655), bg='white'),
 'challenger': dict(src=L03, box=(235,30,460,660), bg='white', mirror='L', axis=342.5, glass=[(200,270)]),
 'virgin':    dict(src=L03, box=(1380,40,1570,655), bg='white'),
 'yeti':      dict(src=L04, box=(35,125,298,660), bg='white', glass=[(0,205),(430,2000)], vopen=14),
 'highlander':dict(src=POST, box=(370,50,630,845), bg='blue', glass=[(0,250)]),
}
META = {
 'bandipur': ('https://ictc.com.np/ (Highland Distillery line-up artwork; local copy assets/brand/hd-candidates/03-*)','ICTC Pvt. Ltd. / Highland Distillery Pvt. Ltd.','official'),
 'gurkhas-guns': ('same as bandipur (hd-candidates/03-*)','ICTC Pvt. Ltd. / Highland Distillery Pvt. Ltd.','official'),
 'challenger': ('same as bandipur (hd-candidates/03-*)','ICTC Pvt. Ltd. / Highland Distillery Pvt. Ltd.','official'),
 'virgin': ('same as bandipur (hd-candidates/03-*)','ICTC Pvt. Ltd. / Highland Distillery Pvt. Ltd.','official'),
 'yeti': ('https://ictc.com.np/ (Highland Distillery line-up artwork; local copy assets/brand/hd-candidates/04-*)','ICTC Pvt. Ltd. / Highland Distillery Pvt. Ltd.','official'),
 'highlander': ('https://ictc.com.np/video-placeholder/highlander-placeholder.jpg','ICTC Pvt. Ltd. / Highland Distillery Pvt. Ltd.','official'),
}

def load(path):
    im = Image.open(path).convert('RGBA')
    bg = Image.new('RGBA', im.size, (255,255,255,255)); bg.alpha_composite(im)
    return np.array(bg.convert('RGB'))

def background(rgb, kind):
    h, w = rgb.shape[:2]
    if kind == 'white':
        cand = (rgb.min(2) >= 243)
        lab, _ = ndi.label(cand)
        ids = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:,0], lab[:,-1]]))) - {0}
        return np.isin(lab, list(ids))
    m = np.zeros((h+2, w+2), np.uint8)
    img = rgb.copy()
    for x in range(0, w, 4):
        for y in (0, h-1):
            if not m[y+1, x+1]:
                cv2.floodFill(img, m, (x, y), 0, (5,5,5), (5,5,5), 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    for y in range(0, h, 4):
        for x in (0, w-1):
            if not m[y+1, x+1]:
                cv2.floodFill(img, m, (x, y), 0, (5,5,5), (5,5,5), 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    return m[1:-1, 1:-1] > 0

def mirror_fix(sil, axis_x, side):
    h, w = sil.shape
    out = sil.copy()
    ax = axis_x
    for y in range(h):
        xs = np.where(sil[y])[0]
        if len(xs) == 0: continue
        if side == 'R':   # rebuild right edge from left edge
            l = xs.min(); r = int(round(2*ax - l))
            out[y, :] = False; out[y, l:min(r, w-1)+1] = True
        else:
            r = xs.max(); l = int(round(2*ax - r))
            out[y, :] = False; out[y, max(l,0):r+1] = True
    return out

def process(slug, cfg):
    rgb_full = load(cfg['src'])
    x0, y0, x1, y1 = cfg['box']
    rgb = rgb_full[y0:y1, x0:x1].copy()
    bgm = background(rgb, cfg['bg'])
    sil = ~bgm
    sil = ndi.binary_opening(sil, iterations=1)
    lab, n = ndi.label(sil)
    if n > 1:
        sizes = ndi.sum(sil, lab, range(1, n+1)); sil = lab == (1 + int(np.argmax(sizes)))
    sil = ndi.binary_fill_holes(sil)
    if cfg.get('vopen'):
        sil = ndi.binary_opening(sil, structure=np.ones((cfg['vopen'],1)))
    if cfg.get('mirror'):
        sil = mirror_fix(sil, cfg['axis'] - x0, cfg['mirror'])
        sil = ndi.binary_opening(sil, iterations=1)
        lab, n = ndi.label(sil)
        if n > 1:
            sizes = ndi.sum(sil, lab, range(1, n+1)); sil = lab == (1 + int(np.argmax(sizes)))
    # 1px inward trim removes the bright anti-alias fringe from the old background
    core = ndi.binary_erosion(sil, iterations=2)
    # colour decontamination: edge pixels take colour from nearest core pixel
    idx = ndi.distance_transform_edt(~core, return_distances=False, return_indices=True)
    col = rgb[idx[0], idx[1]].astype(np.float32)
    col[core] = rgb[core]
    band = ndi.binary_erosion(sil, iterations=1)
    col[~band & sil] = rgb[idx[0], idx[1]][~band & sil]
    # soft alpha: slightly blurred silhouette, eroded half a pixel
    alpha = cv2.GaussianBlur(ndi.binary_erosion(sil, iterations=1).astype(np.float32), (0,0), 0.8)
    # clear-glass zones: estimate transparency (bright, low-saturation pixels inside the glass)
    for (ya, yb) in cfg.get('glass', []):
        zone = np.zeros_like(sil); zone[ya:yb] = True
        mx = rgb.max(2).astype(np.float32); mn = rgb.min(2).astype(np.float32)
        sat = (mx - mn) / np.maximum(mx, 1)
        clear = cv2.GaussianBlur((zone & core & (mn > 190) & (sat < 0.12)).astype(np.float32), (0,0), 2.0)
        mn = cv2.GaussianBlur(mn, (0,0), 1.5)
        dark = (255 - mn) / 90.0
        a = np.clip(0.10 + dark, 0.10, 0.85)
        # un-matte against white so the colour stays the glass' own
        c = (rgb.astype(np.float32) - (1 - a[...,None]) * 255) / a[...,None]
        c = np.clip(c, 0, 255)
        alpha = alpha * (1 - clear + clear * a)
        col = col * (1 - clear[...,None]) + clear[...,None] * (0.5*c + 0.5*np.array([205,222,238],np.float32))
    # exposure/colour normalisation: map the 0.3..99.7 luma percentile of opaque pixels onto a shared range
    op = core
    lum = (0.2126*col[...,0] + 0.7152*col[...,1] + 0.0722*col[...,2])
    lo, hi = np.percentile(lum[op], [0.5, 99.5])
    col = np.clip(0.5*col + 0.5*np.clip((col - lo) / max(hi - lo, 1) * 255, 0, 255), 0, 255)
    lum = (0.2126*col[...,0] + 0.7152*col[...,1] + 0.0722*col[...,2])
    med = np.median(lum[op]); g = np.log(0.5) / np.log(max(med, 1)/255)
    g = float(np.clip(g, 0.9, 1.12))
    col = 255 * (col/255) ** g
    # subtle cool rim on the silhouette edge
    rim = ndi.binary_erosion(sil, iterations=1) & ~ndi.binary_erosion(sil, iterations=4)
    rim = cv2.GaussianBlur(rim.astype(np.float32), (0,0), 1.2)[...,None] * 0.18
    col = col * (1 - rim) + np.array([150,190,230],np.float32) * rim
    # careful unsharp mask (labels stay as they are, just crisper)
    blur = cv2.GaussianBlur(col, (0,0), 1.1)
    col = np.clip(col + 0.6 * (col - blur), 0, 255)
    out = np.dstack([col, alpha*255]).astype(np.uint8)
    out[alpha < 0.02] = 0
    # tight crop
    ys, xs = np.where(alpha > 0.02)
    cx0, cx1, cy0, cy1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    img = Image.fromarray(out[cy0:cy1, cx0:cx1], 'RGBA')
    ax = (cfg['axis'] - x0 - cx0) if cfg.get('axis') else None
    if ax is None:
        ax = (np.where(sil[cy0:cy0+20])[1].mean() - cx0)
    return img, float(ax)

def save(img, name, q=90):
    p = OUT + name
    img.save(p, 'WEBP', quality=q, alpha_quality=100, method=6)
    return os.path.getsize(p)

man = []
PAD = 6
for slug, cfg in B.items():
    img, ax = process(slug, cfg)
    w, h = img.size
    padded = Image.new('RGBA', (w+2*PAD, h+2*PAD), (0,0,0,0)); padded.paste(img, (PAD,PAD))
    full = padded; q = 90
    b_full = save(full, f'{slug}.webp', q)
    while b_full > 200_000 and q > 80:
        q -= 3; b_full = save(full, f'{slug}.webp', q)
    half = full.resize((round(full.width/2), round(full.height/2)), Image.LANCZOS)
    b_half = save(half, f'{slug}@1x.webp', 88)
    q2 = 88
    while b_half > 70_000 and q2 > 70:
        q2 -= 4; b_half = save(half, f'{slug}@1x.webp', q2)
    man.append(dict(slug=slug, file=f'{slug}.webp', width=full.width, height=full.height,
        file_1x=f'{slug}@1x.webp', width_1x=half.width, height_1x=half.height,
        native_bottle_px_height=h, lip=dict(x=round(ax+PAD,1), y=PAD+2),
        source_url=META[slug][0], owner=META[slug][1], origin=META[slug][2],
        upscale_factor=1.0, bytes=b_full, bytes_1x=b_half,
        notes='cut out by flood-fill/edge-aware matte; no AI, no upscaling; labels untouched (unsharp 0.6 only)'))
    if slug == 'highlander':
        L = img.copy()   # tight crop, bottom flush, no padding
        bL = save(L, 'highlander-L.webp', 90)
        man.append(dict(slug='highlander-L', file='highlander-L.webp', width=L.width, height=L.height,
            native_bottle_px_height=L.height, lip=dict(x=round(ax,1), y=2), source_url=META[slug][0],
            owner=META[slug][1], origin='official', upscale_factor=1.0, bytes=bL,
            notes='same cut-out as highlander, tight crop, bottom flush so it sits as the letter L'))
for m in man:
    if m['slug'] in ('highlander','highlander-L','yeti','challenger','bandipur'):
        pass
flags = {'highlander': 'clear glass estimated from a blue-background poster: needs client photo on a dark/neutral background',
         'yeti': 'clear glass transparency estimated from a white-background render: needs client photo'}
for m in man:
    if m['slug'] in flags: m['needs_client_photo'] = flags[m['slug']]
    if m['slug'] == 'highlander-L': m['needs_client_photo'] = flags['highlander']
json.dump({'generated_by':'scripts/media/make_bottles.py','bottles':man}, open(OUT+'manifest.json','w'), indent=2)
print(json.dumps([(m['slug'], m['width'], m['height'], m['bytes'], m.get('bytes_1x')) for m in man]))
