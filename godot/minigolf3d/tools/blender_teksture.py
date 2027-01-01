"""Minigolf 3D - brezšivne teksture in panorame neba (numpy v Blenderjevem Pythonu).
  blender --background --factory-startup --python tools/blender_teksture.py
Zapiše textures/*.png in textures/nebo_*.webp."""
import bpy, os, numpy as np
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'textures'); os.makedirs(OUT, exist_ok=True)
rs = np.random.RandomState(7)


def save(name, rgb, fmt='PNG', q=88):
    h, w = rgb.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False)
    a = np.ones((h, w, 4), np.float32); a[..., :3] = np.clip(rgb, 0, 1)
    img.pixels.foreach_set(a[::-1].ravel())
    s = bpy.context.scene.render.image_settings
    s.file_format = fmt; s.color_mode = 'RGB'; s.quality = q
    bpy.context.scene.view_settings.view_transform = 'Standard'
    p = os.path.join(OUT, name + ('.png' if fmt == 'PNG' else '.webp'))
    img.save_render(p); print('TEKSTURA', name, os.path.getsize(p) // 1024, 'KB')


def fbm(h, w, ch, cw, oct=5, gain=.5, seed=0):
    """Periodičen vrednostni šum (0-1)."""
    r = np.random.RandomState(seed); out = np.zeros((h, w)); amp = 1; tot = 0
    for o in range(oct):
        g = r.rand(ch, cw); y = np.arange(h) * ch / h; x = np.arange(w) * cw / w
        y0 = y.astype(int); x0 = x.astype(int); fy = y - y0; fx = x - x0
        fy = (fy * fy * (3 - 2 * fy))[:, None]; fx = (fx * fx * (3 - 2 * fx))[None]
        y1 = (y0 + 1) % ch; x1 = (x0 + 1) % cw; y0 %= ch; x0 %= cw
        out += amp * ((g[np.ix_(y0, x0)] * (1 - fx) + g[np.ix_(y0, x1)] * fx) * (1 - fy) + (g[np.ix_(y1, x0)] * (1 - fx) + g[np.ix_(y1, x1)] * fx) * fy)
        tot += amp; amp *= gain
        ch = min(ch * 2, h); cw = min(cw * 2, w)
    return out / tot


def n01(a): return (a - a.min()) / (a.max() - a.min())
def g3(a): return np.repeat(a[..., None], 3, 2)
def mix(a, b, t): return np.array(a) * (1 - t[..., None]) + np.array(b) * t[..., None]
def blur(a, k):
    for ax in (0, 1):
        a = sum(np.roll(a, i, ax) for i in range(-k, k + 1)) / (2 * k + 1)
    return a


N = 256
fib = np.zeros((N, N))                       # filc: kratka vlakna
for i in range(9000):
    x, y = rs.randint(0, N, 2); a = rs.rand() * np.pi; v = rs.rand()
    for t in range(6): fib[int(y + t * np.sin(a)) % N, int(x + t * np.cos(a)) % N] = v
save('filc', g3(.5 + .5 * (n01(blur(fib, 1)) * .7 + .3 * fbm(N, N, 8, 8, 4, seed=1) - .5)))
# splošni šum: R nizka, G srednja, B visoka frekvenca
save('sum', np.stack([n01(fbm(N, N, 4, 4, 4, seed=2)), n01(fbm(N, N, 12, 12, 4, seed=3)), n01(fbm(N, N, 64, 64, 2, seed=4))], -1))
# les: deske vzdolž x
W = 512; g = fbm(N, W, 32, 2, 5, .6, 5); warp = fbm(N, W, 4, 3, 3, seed=6)
y = np.arange(N)[:, None] / N
ring = .5 + .5 * np.sin((y * 14 + warp * 5) * 2 * np.pi)
t = np.clip(.55 * g + .3 * ring + .2 * fbm(N, W, 128, 4, 2, seed=8), 0, 1)
save('les', g3(.45 + .55 * n01(t)))
# kamnit zid: vrste kamnov
S = 512; wall = np.zeros((S, S)); ton = np.zeros((S, S)); rows = 8; hr = S // rows
yy, xx = np.mgrid[0:S, 0:S]; edge = np.full((S, S), 99.)
jit = (fbm(S, S, 16, 16, 3, seed=9) - .5) * 9; jit2 = (fbm(S, S, 16, 16, 3, seed=10) - .5) * 9
for r in range(rows):
    cuts = np.sort((np.arange(6) + rs.rand(6) * .45) * S / 6 + rs.rand() * 60)
    m = ((yy + jit) % S) // hr == r; u = (xx + jit2) % S
    d = np.min([np.abs((u - c + S / 2) % S - S / 2) for c in cuts], 0); idx = np.searchsorted(cuts, u) % 6
    vy = ((yy + jit) % S) % hr; d = np.minimum(d, np.minimum(vy, hr - vy)); tt = rs.rand(6)
    edge = np.where(m, d, edge); ton = np.where(m, tt[idx], ton)
k = np.clip(edge / 9, 0, 1) ** .6
save('zid', g3(np.clip((.3 + .5 * k + .18 * k * (ton - .5) * 2) * (.82 + .36 * fbm(S, S, 32, 32, 4, seed=11)), 0, 1)))
# trata
b = np.zeros((S, S))
for i in range(26000):
    x, y = rs.randint(0, S, 2); a = rs.rand() * 2 * np.pi; v = .3 + .7 * rs.rand(); L = rs.randint(5, 12)
    for t in range(L): b[int(y + t * np.sin(a)) % S, int(x + t * np.cos(a)) % S] = v * (.5 + .5 * t / L)
save('trata', g3(np.clip(.25 + .75 * n01(.75 * b + .25 * blur(b, 3)), 0, 1)))


def nebo(name, zen, hor, sun_az, sun_el, sun_c, cloud, shade, haze, hill, seed, cover):
    H, W = 1024, 2048
    v = (np.arange(H) + .5) / H; u = (np.arange(W) + .5) / W
    el = (.5 - v)[:, None] * np.pi * np.ones((1, W)); az = (u - .5)[None] * 2 * np.pi * np.ones((H, 1))   # az 0 = -z
    d = np.stack([np.cos(el) * np.sin(az), np.sin(el), -np.cos(el) * np.cos(az)], -1)
    sd = np.array([np.cos(sun_el) * np.sin(sun_az), np.sin(sun_el), -np.cos(sun_el) * np.cos(sun_az)])
    c = np.clip(d @ sd, 0, 1)
    t = np.clip(np.sin(np.clip(el, 0, None)), 0, 1) ** .55
    col = mix(hor, zen, t)
    col += np.array(sun_c) * ((c ** 8) * .16 + (c ** 90) * .3 + np.clip((c - .9993) * 2500, 0, 1))[..., None]
    # oblaki na ravnini
    yk = np.clip(d[..., 1], .02, None); px = d[..., 0] / (yk + .16); pz = d[..., 2] / (yk + .16)
    def samp(tex, sx, sy):
        h, w = tex.shape; X = (sx % 1) * w; Y = (sy % 1) * h; x0 = X.astype(int) % w; y0 = Y.astype(int) % h; fx = X % 1; fy = Y % 1
        return (tex[y0, x0] * (1 - fx) + tex[y0, (x0 + 1) % w] * fx) * (1 - fy) + (tex[(y0 + 1) % h, x0] * (1 - fx) + tex[(y0 + 1) % h, (x0 + 1) % w] * fx) * fy
    T = n01(fbm(1024, 1024, 5, 5, 8, .53, seed)); big = n01(fbm(256, 256, 3, 3, 3, seed=seed + 1))
    def dens(o): return np.clip((samp(T, px * .105 + .3 + sd[0] * o, pz * .105 + .6 + sd[2] * o) * .75 + samp(big, px * .07, pz * .07) * .4 - cover) * 5.5, 0, 1)
    den = dens(0); lit = np.clip(1.12 - .45 * dens(.014) - .3 * dens(.04) + .25 * c ** 4, 0, 1)
    fade = np.clip((d[..., 1] - .03) / .16, 0, 1)
    cc = mix(shade, cloud, lit); a = (den * den * (3 - 2 * den) * fade * .95)[..., None]; col = col * (1 - a) + cc * a
    # gore v meglici: trije grebeni
    for i, (amp, base, f) in enumerate(((.16, .05, 8), (.085, .03, 13), (.04, .012, 26))):
        rid = fbm(4, W, 1, f, 6, .5, seed + 20 + i)[0]; rid = 1 - np.abs(rid * 2 - 1) if i == 0 else rid
        top = base + amp * np.clip(n01(rid) ** (1.5 if i == 0 else 1), 0, 1)
        m = np.clip((top[None] - el) / .0022, 0, 1); k = (.78, .55, .3)[i]
        rel = np.clip(el / (top[None] + 1e-5), 0, 1)
        hc = np.array(hill) * (1 - k) + np.array(haze) * k
        tex = fbm(H, W, 128, 256, 4, seed=seed + 30 + i) - .5
        layer = hc + ((rel * .1 - .02) + tex * (.12, .09, .07)[i])[..., None] * (1.2 - k)
        if i == 0:
            snow = np.clip((el / .15 + tex * .9 - .72) * 7, 0, 1)[..., None]; layer = layer * (1 - snow) + np.array(cloud) * .94 * snow
        col = col * (1 - m[..., None]) + layer * m[..., None]
    low = np.clip(-el / .03 + .3, 0, 1)[..., None] * (el < .004)[..., None]; col = col * (1 - low) + (np.array(hill) * .35 + np.array(haze) * .65) * low
    save(name, col + (rs.rand(H, W, 1) - .5) / 255, 'WEBP', 86)


R = np.radians
nebo('nebo_jutro', (.20, .46, .84), (.76, .88, .95), R(-122), R(46), (1, .95, .8), (1, 1, 1), (.70, .77, .86), (.74, .85, .92), (.30, .46, .30), 41, .50)
nebo('nebo_jesen', (.30, .53, .80), (.93, .87, .76), R(118), R(34), (1, .86, .6), (1, .98, .93), (.78, .74, .74), (.90, .84, .75), (.50, .40, .24), 57, .50)
nebo('nebo_vecer', (.25, .28, .56), (.99, .68, .46), R(-68), R(17), (1, .66, .35), (1, .80, .66), (.60, .44, .58), (.93, .62, .50), (.25, .23, .32), 73, .48)
