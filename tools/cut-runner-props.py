import numpy as np, sys, os
from PIL import Image, ImageFilter
from collections import deque
SHEETS = {
 'fortress': ('/mnt/user-data/uploads/caba639e-image.jpg', ['wall','pillar','tower','banner','brazier','cannonballs','sandbags','statue','spears']),
 'ambush':   ('/mnt/user-data/uploads/5293047f-image.jpg', ['barricade','fence','deadtree','pine','warbanner','campfire','boulder','fern','wheel']),
 'standard': ('/mnt/user-data/uploads/06e38825-image.jpg', ['wall','post','tower','banner','brazier','crates','bush','tree','rocks']),
}
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
def dilate(m):
    r = m.copy()
    r[1:] |= m[:-1]; r[:-1] |= m[1:]; r[:,1:] |= m[:,:-1]; r[:,:-1] |= m[:,1:]
    return r
for theme,(path,names) in SHEETS.items():
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    H,W,_ = im.shape
    border = np.concatenate([im[:8].reshape(-1,3), im[-8:].reshape(-1,3), im[:,:8].reshape(-1,3), im[:,-8:].reshape(-1,3)])
    bg = np.median(border, axis=0)
    d = np.sqrt(((im-bg)**2).sum(-1))
    # object mask at 1/4 scale for component labelling
    sm = d[::4, ::4] > 45
    h,w = sm.shape
    lab = np.zeros((h,w), np.int32); comps=[]
    for y in range(h):
        for x in range(w):
            if sm[y,x] and not lab[y,x]:
                q=deque([(y,x)]); lab[y,x]=len(comps)+1; pts=[]
                while q:
                    cy,cx=q.popleft(); pts.append((cy,cx))
                    for ny in range(max(0,cy-2),min(h,cy+3)):
                        for nx in range(max(0,cx-2),min(w,cx+3)):
                            if sm[ny,nx] and not lab[ny,nx]:
                                lab[ny,nx]=len(comps)+1; q.append((ny,nx))
                comps.append(pts)
    cells={}
    for pts in comps:
        if len(pts) < 40: continue
        ys=[p[0] for p in pts]; xs=[p[1] for p in pts]
        cy=sum(ys)/len(ys)*4; cx=sum(xs)/len(xs)*4
        key=(min(2,int(cy/(H/3))), min(2,int(cx/(W/3))))
        bx=[min(ys)*4, min(xs)*4, max(ys)*4+4, max(xs)*4+4]
        if key in cells:
            o=cells[key]; cells[key]=[min(o[0],bx[0]),min(o[1],bx[1]),max(o[2],bx[2]),max(o[3],bx[3])]
        else: cells[key]=bx
    boxes=[cells[k] for k in sorted(cells)]
    print(theme, len(boxes), boxes)
    for name,b in zip(names, boxes):
        y0=max(0,b[0]-30); x0=max(0,b[1]-30); y1=min(H,b[2]+40); x1=min(W,b[3]+30)
        c = im[y0:y1, x0:x1]; dc = d[y0:y1, x0:x1]
        ratio = c / bg
        mr = ratio.mean(-1)
        sat = (c.max(-1) - c.min(-1)) / np.maximum(1, c.max(-1))
        shadowish = (np.abs(ratio - mr[...,None]).max(-1) < 0.13) & (mr > 0.72) & (sat < 0.24)
        cand = (dc < 26) | shadowish
        reg = np.zeros_like(cand); reg[0,:]=cand[0,:]; reg[-1,:]=cand[-1,:]; reg[:,0]=cand[:,0]; reg[:,-1]=cand[:,-1]
        for _ in range(4000):
            nr = dilate(reg) & cand
            if (nr==reg).all(): break
            reg = nr
        reg = reg | (dc < 22) | (shadowish & (mr > 0.82))
        luma = c.mean(-1); bl = bg.mean()
        sh_a = np.clip((bl - luma)/bl * 2.6, 0, 0.55)
        alpha = np.where(reg, sh_a, 1.0)
        rgb = np.where(reg[...,None], 0.0, c)
        # decontaminate edge pixels next to background
        edge = (~reg) & dilate(reg)
        a = Image.fromarray((alpha*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
        al = np.asarray(a).astype(np.float32)/255
        al = np.where(reg, alpha, np.maximum(al, np.where(edge, 0.0, 1.0)))
        al = np.where(edge, np.minimum(1.0, np.clip(dc/70,0.35,1.0)), al)
        # drop stray specks from neighbouring props: keep blobs at least 2% of the biggest
        solid = al[::2, ::2] > 0.6
        hh, ww = solid.shape
        lb = np.zeros((hh, ww), np.int32); sizes = [0]
        for yy in range(hh):
            for xx in range(ww):
                if solid[yy, xx] and not lb[yy, xx]:
                    k = len(sizes); lb[yy, xx] = k; q = deque([(yy, xx)]); n = 0
                    while q:
                        cy, cx = q.popleft(); n += 1
                        for ny, nx in ((cy+1,cx),(cy-1,cx),(cy,cx+1),(cy,cx-1)):
                            if 0 <= ny < hh and 0 <= nx < ww and solid[ny, nx] and not lb[ny, nx]:
                                lb[ny, nx] = k; q.append((ny, nx))
                    sizes.append(n)
        big = max(sizes)
        keepk = np.array([s_ >= big * 0.02 for s_ in sizes]); keepk[0] = False
        keep = keepk[lb]
        keep = np.repeat(np.repeat(keep, 2, 0), 2, 1)[:al.shape[0], :al.shape[1]]
        for _ in range(6): keep = dilate(keep)
        al = np.where(keep | (reg & (al < 0.6)), al, 0.0)
        img = Image.fromarray(np.dstack([rgb, al*255]).astype(np.uint8), 'RGBA')
        bb = img.getchannel('A').point(lambda v: 255 if v>8 else 0).getbbox()
        img = img.crop(bb)
        tgt = 220
        if img.height > tgt: img = img.resize((round(img.width*tgt/img.height), tgt), Image.LANCZOS)
        fn = f'{out}/{theme}-{name}.webp'
        img.save(fn, 'WEBP', quality=88, method=6)
        print(' ', fn, img.size)
