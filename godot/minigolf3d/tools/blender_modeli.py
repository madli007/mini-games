"""Minigolf 3D - modeli v Blenderju (brez okna). Izvozi models/*.glb z barvami v ogliščih (vpečeno senčenje AO).

  blender --background --factory-startup --python tools/blender_modeli.py -- [ime ...]

Vsak model ima največ dva materiala: "trdno" in "listje" (alfa barve = koliko se ziblje v vetru).
Blender: z gor, -y je Godotov +z (spredaj).
"""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models')
only = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]


class M:
    """Nabiralnik geometrije: oglišča, ploskve z barvo, materialom, gladkostjo."""
    def __init__(s):
        s.v, s.f, s.c, s.m, s.sm, s.n = [], [], [], [], [], {}

    def add(s, bm, col, mat=0, smooth=False, sway=0.0, var=0.05, grad=None, center=None):
        o = len(s.v)
        bm.verts.ensure_lookup_table()
        bm.verts.index_update()
        for v in bm.verts:
            s.v.append(v.co.copy())
            if center is not None:
                s.n[len(s.v) - 1] = (v.co - center).normalized()
        base = lin(col) if isinstance(col, str) else col
        for f in bm.faces:
            k = 1 + random.uniform(-var, var)
            cs = []
            for v in f.verts:
                g = grad(v.co) if grad else 1.0
                sw = sway(v.co) if callable(sway) else sway
                cs.append([min(1, b * k * g) for b in base] + [sw])
            s.f.append([o + v.index for v in f.verts])
            s.c.append(cs); s.m.append(mat); s.sm.append(smooth)
        bm.free()

    def box(s, size, pos, col, rot=(0, 0, 0), bevel=0.02, seg=1, taper=1.0, **k):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            t = taper if v.co.z > 0 else 1
            v.co = Vector((v.co.x * size[0] * t, v.co.y * size[1] * t, v.co.z * size[2]))
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .45), segments=seg, affect='EDGES', profile=.6)
        bm.transform(Matrix.Translation(pos) @ euler(rot))
        s.add(bm, col, **k)

    def cyl(s, r1, r2, h, pos, col, n=12, rot=(0, 0, 0), bevel=0.0, **k):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=max(r2, 1e-4), depth=h)
        if bevel:
            es = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5]
            bmesh.ops.bevel(bm, geom=es, offset=bevel, segments=2, affect='EDGES', profile=.6)
        bm.transform(Matrix.Translation(pos) @ euler(rot) @ Matrix.Translation((0, 0, h / 2)))
        s.add(bm, col, **k)

    def ball(s, r, pos, col, sub=2, scale=(1, 1, 1), bump=0.0, freq=1.5, seed=0, **k):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        for v in bm.verts:
            d = 1 + bump * noise.noise(v.co * freq + Vector((seed * 7.1, seed * 3.3, seed)))
            v.co = Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2])) * r * d
        bm.transform(Matrix.Translation(pos))
        s.add(bm, col, **k)

    def leaves(s, r, pos, col, count, size, scale=(1, 1, 1), sway=.5, center=None, droop=.35):
        """Lističi (rombi) po površini kepe: listnat obris brez prosojnosti."""
        for i in range(count):
            z = random.uniform(-.75, 1); a = random.uniform(0, math.tau); q = math.sqrt(max(0, 1 - z * z))
            n = Vector((q * math.cos(a), q * math.sin(a), z))
            p = Vector(pos) + Vector((n.x * scale[0], n.y * scale[1], n.z * scale[2])) * r * random.uniform(.9, 1.1)
            t = n.cross(Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-1, 1)))).normalized()
            up = (n.cross(t) + n * random.uniform(.2, .9) - Vector((0, 0, droop))).normalized()
            side = up.cross(n).normalized()
            l = size * random.uniform(.7, 1.3)
            bm = bmesh.new()
            vs = [bm.verts.new(p + side * x * l + up * y * l) for x, y in ((0, -.5), (.34, 0), (0, .8), (-.34, 0))]
            bm.faces.new(vs)
            s.add(bm, col, mat=1, smooth=True, sway=sway, var=.22, center=Vector(center or pos) - n * .01)

    def crown(s, blobs, col, count=60, size=.2, center=None, seed=0):
        c = Vector(center or (0, 0, sum(b[0][2] for b in blobs) / len(blobs)))
        for i, (p, r) in enumerate(blobs):
            s.ball(r * .93, p, [x * .74 for x in lin(col)], sub=2, bump=.28, seed=seed + i, scale=(1, 1, .85), mat=1, smooth=True, sway=.35, var=.1, center=c)
            s.leaves(r, p, col, int(count * r * r), size, scale=(1, 1, .85), center=c)

    def write(s, name, ao=1.0, dist=1.4, ground=True, pull=.12):
        me = bpy.data.meshes.new(name)
        me.from_pydata(s.v, [], s.f)
        for mn in ('trdno', 'listje'):
            me.materials.append(bpy.data.materials.get(mn) or bpy.data.materials.new(mn))
        for p, m, sm in zip(me.polygons, s.m, s.sm):
            p.material_index = m; p.use_smooth = sm
        me.update()
        if s.n:
            nn = [None] * len(me.loops)
            for p in me.polygons:
                for li in p.loop_indices:
                    vi = me.loops[li].vertex_index
                    n = s.n.get(vi)
                    nn[li] = n if n is not None else (me.vertices[vi].normal if p.use_smooth else p.normal)
            me.normals_split_custom_set([tuple(n) for n in nn])
        # Senčenje: žarki po polkrogli iz vsakega oglišča ploskve
        bvh = BVHTree.FromPolygons(s.v, s.f)
        random.seed(5)
        dirs = []
        while len(dirs) < 40:
            d = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1)))
            if d.length > .01: dirs.append(d.normalized())
        col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
        cache = {}
        for p, cs in zip(me.polygons, s.c):
            for k, li in enumerate(p.loop_indices):
                vi = me.loops[li].vertex_index
                n = s.n.get(vi) or p.normal
                key = (vi, round(n.x, 1), round(n.y, 1), round(n.z, 1))
                if key not in cache:
                    o = s.v[vi] * (1 - pull) + p.center * pull + n * .02
                    hit = 0.0; tot = 0.0
                    for d in dirs:
                        w = d.dot(n)
                        if w < 0: d = -d; w = -w
                        tot += w
                        h = bvh.ray_cast(o, d, dist)
                        if h[0] is not None: hit += w * (1 - h[3] / dist * .6)
                        elif ground and d.z < 0 and -o.z / d.z < dist: hit += w * .7
                    cache[key] = 1 - ao * .85 * hit / tot
                a = cache[key]
                c = cs[k]
                col.data[li].color = (c[0] * a, c[1] * a, c[2] * a, c[3])
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        bpy.ops.object.select_all(action='DESELECT')
        ob.select_set(True); bpy.context.view_layer.objects.active = ob
        for i in reversed(range(len(me.materials))):
            if not any(p.material_index == i for p in me.polygons):
                me.materials.pop(index=i)
        me.color_attributes.active_color = me.color_attributes['Col']
        bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', use_selection=True, export_yup=True,
                                  export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_texcoords=False, export_materials='EXPORT')
        me.calc_loop_triangles()
        print('MODEL %-12s %5d trikotnikov' % (name, len(me.loop_triangles)))
        bpy.data.objects.remove(ob)


def euler(r):
    return Matrix.Rotation(r[2], 4, 'Z') @ Matrix.Rotation(r[1], 4, 'Y') @ Matrix.Rotation(r[0], 4, 'X')


BARK, BARK2 = '#7a5a40', '#8d7a66'
WOOD, WOOD_D = '#a8703f', '#6f4526'
STONE = '#a39c90'


def trunk(m, h, r, col=BARK, lean=.12, n=9, top=.5):
    p = Vector((0, 0, -.1)); rr = r * 1.5
    for i in range(5):
        q = Vector((math.sin(i * 1.7) * lean * i / 5, math.cos(i * 1.3) * lean * i / 5, h * (i + 1) / 5))
        r2 = r * (1 - (1 - top) * (i + 1) / 5)
        d = q - p
        m.cyl(rr, r2, d.length * 1.04, p, col, n=n, rot=(0, math.atan2(math.hypot(d.x, d.y), d.z), math.atan2(d.y, d.x)), smooth=True, var=.08)
        p, rr = q, r2
    return p


def tree(name, seed, col, h=2.6, blobs=7, spread=1.05, r=1.0, bark=BARK):
    random.seed(seed); m = M()
    t = trunk(m, h * .8, .17, bark)
    for i in range(3):
        a = i * 2.1 + seed
        m.cyl(.07, .03, 1.0, (t.x * .7, t.y * .7, h * .55), bark, n=6, rot=(0, .75, a), smooth=True)
    bl = [((t.x, t.y, h + .65), r * 1.05)]
    for i in range(blobs - 1):
        a = i * math.tau / (blobs - 1) + random.uniform(-.3, .3)
        bl.append(((math.cos(a) * spread, math.sin(a) * spread, h + random.uniform(-.25, .5)), r * random.uniform(.68, .88)))
    m.crown(bl, col, count=120, size=.24, center=(0, 0, h - .1), seed=seed)
    m.write(name)


def spruce(name, seed, h=5.2, r=1.35):
    random.seed(seed); m = M()
    trunk(m, 1.0, .15, '#5f4632', lean=0)
    n = 8
    for i in range(n):
        k = i / (n - 1); z = .65 + k * (h - 1.35); rr = r * (1 - k) ** .85 + .16; hh = .95 - k * .25
        bm = bmesh.new(); seg = 18
        top = bm.verts.new((0, 0, z + hh)); ring = []; inner = []
        for j in range(seg):
            a = j * math.tau / seg + i * .5
            q = rr * (1.08 if j % 2 else .78) * random.uniform(.9, 1.08)
            ring.append(bm.verts.new((math.cos(a) * q, math.sin(a) * q, z - (.16 if j % 2 else .02) * (1 + rr) * .8)))
        low = bm.verts.new((0, 0, z + .12))
        for j in range(seg):
            bm.faces.new((top, ring[j], ring[(j + 1) % seg])); bm.faces.new((low, ring[(j + 1) % seg], ring[j]))
        m.add(bm, '#3f7a45', mat=1, smooth=False, sway=.12 + .25 * k, var=.16, grad=lambda c, z=z, hh=hh: .72 + .5 * math.hypot(c.x, c.y) / r if c.z < z + hh * .6 else .8)
    m.write(name)


def bush(name, seed, col, flowers=None):
    random.seed(seed); m = M()
    bl = [((0, 0, .32), .5), ((.42, .1, .24), .38), ((-.38, .16, .26), .4), ((.05, -.36, .22), .36)]
    m.crown(bl, col, count=230, size=.13, center=(0, 0, -.1), seed=seed)
    if flowers:
        for i in range(34):
            p, r = random.choice(bl)
            z = random.uniform(.15, 1); a = random.uniform(0, math.tau); q = math.sqrt(1 - z * z)
            m.ball(.052, (p[0] + q * math.cos(a) * r * 1.06, p[1] + q * math.sin(a) * r * 1.06, p[2] + z * r * .95), flowers, sub=1, var=.15, sway=.4)
    m.write(name, dist=.6)


def rock(name, seed, parts):
    random.seed(seed); m = M()
    for i, (p, r, sc) in enumerate(parts):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
        cuts = [Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(.3, .8))).normalized() for _ in range(11)]
        for v in bm.verts:
            c = v.co.copy()
            for d in cuts:
                e = c.dot(d) - .74
                if e > 0: c -= d * e
            v.co = Vector((c.x * sc[0], c.y * sc[1], c.z * sc[2])) * r * (1 + .05 * noise.noise(c * 3)) + Vector(p)
        bmesh.ops.dissolve_limit(bm, angle_limit=.14, verts=bm.verts[:], edges=bm.edges[:])
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        m.add(bm, STONE, var=.07, grad=lambda c: .8 + .3 * min(1, max(0, c.z / .5)))
    m.write(name, dist=.8)


def flowers(name, seed, col, mid='#f6c63c'):
    random.seed(seed); m = M()
    for i in range(7):
        a = random.uniform(0, math.tau); d = random.uniform(.05, .38); x, y = math.cos(a) * d, math.sin(a) * d
        h = random.uniform(.26, .46)
        m.cyl(.012, .01, h, (x, y, 0), '#4f8a38', n=4, sway=.4)
        for k in range(2):
            b = random.uniform(0, math.tau); bm = bmesh.new()
            u = Vector((math.cos(b), math.sin(b), 0)); w = Vector((-u.y, u.x, 0)); o = Vector((x, y, .02))
            bm.faces.new([bm.verts.new(q) for q in (o, o + u * .09 + w * .035 + Vector((0, 0, .1)), o + u * .17 + Vector((0, 0, .14)), o + u * .09 - w * .035 + Vector((0, 0, .1)))])
            m.add(bm, '#5b9a40', mat=1, sway=.3)
        c = Vector((x, y, h)); n = 7
        for k in range(n):
            b = k * math.tau / n + i; u = Vector((math.cos(b), math.sin(b), .25)); w = Vector((-math.sin(b), math.cos(b), 0)); bm = bmesh.new()
            bm.faces.new([bm.verts.new(q) for q in (c, c + u * .06 + w * .03, c + u * .105, c + u * .06 - w * .03)])
            m.add(bm, col, mat=0, sway=.5, var=.12)
        m.ball(.026, c + Vector((0, 0, .012)), mid, sub=1, sway=.5)
    m.write(name, ao=.5, dist=.3)


def tuft():
    random.seed(3); m = M()
    for i in range(9):
        a = random.uniform(0, math.tau); d = random.uniform(0, .11); o = Vector((math.cos(a) * d, math.sin(a) * d, -.02))
        b = random.uniform(0, math.tau); u = Vector((math.cos(b), math.sin(b), 0)); w = Vector((-u.y, u.x, 0)) * .016
        h = random.uniform(.14, .27); bm = bmesh.new()
        q = [o - w, o + w, o + u * .025 + w * .8 + Vector((0, 0, h * .6)), o + u * .025 - w * .8 + Vector((0, 0, h * .6)), o + u * .085 + Vector((0, 0, h))]
        v = [bm.verts.new(p) for p in q]; bm.faces.new((v[0], v[1], v[2], v[3])); bm.faces.new((v[3], v[2], v[4]))
        m.add(bm, '#ffffff', mat=1, sway=lambda c: max(0, c.z) * 3, grad=lambda c: .62 + 1.6 * max(0, c.z), center=Vector((0, 0, -2)))
    m.write('travica', ao=0)


def windmill():
    random.seed(8); m = M(); W, D, T, TH = 1.9, 1.1, .72, 1.05
    H = 1.72
    # Kamnito pritličje z obokanim predorom (vzdolž y)
    bm = bmesh.new(); n = 14
    prof = [(-T, 0)] + [(-T * math.cos(k * math.pi / n), (TH - T * .55) + math.sin(k * math.pi / n) * T * .55) for k in range(n + 1)] + [(T, 0)]
    for y in (-D, D):
        pass
    fr = [bm.verts.new((x, -D, z)) for x, z in prof]; bk = [bm.verts.new((x, D, z)) for x, z in prof]
    for i in range(len(prof) - 1): bm.faces.new((fr[i], fr[i + 1], bk[i + 1], bk[i]))
    for ring, y, s in ((fr, -D, 1), (bk, D, -1)):
        tl = [bm.verts.new((x, y, H)) for x, z in prof]
        L0 = bm.verts.new((-W, y, 0)); L1 = bm.verts.new((-W, y, H)); R0 = bm.verts.new((W, y, 0)); R1 = bm.verts.new((W, y, H))
        fs = [(ring[i], tl[i], tl[i + 1], ring[i + 1]) for i in range(1, len(prof) - 2)] + [(L0, L1, tl[1], ring[1], ring[0]), (ring[-1], ring[-2], tl[-2], R1, R0)]
        for f in fs: bm.faces.new(f if s > 0 else f[::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    m.add(bm, '#8f867a', var=.03)
    for s in (-1, 1): m.box((.02, D * 2, H), (s * W, 0, H / 2), '#8f867a', bevel=0)
    # Zidaki: vrste kamnov na sprednji, zadnji in stranskih ploskvah
    def stones(x0, x1, z0, z1, y, side=None):
        z = z0
        while z < z1 - .05:
            h = .24; x = x0 - random.uniform(0, .2)
            while x < x1:
                w = random.uniform(.28, .5); a, b = max(x, x0), min(x + w, x1)
                if b - a > .09:
                    c = ((a + b) / 2, y, z + h / 2)
                    inside = side is None and abs(c[0]) < T + .13 + (b - a) / 2 and c[2] - h / 2 < TH + .12
                    if not inside:
                        sz = (b - a - .025, .09, h - .025); k = random.uniform(.85, 1.15)
                        if side: m.box((.09, sz[0], sz[2]), (side * W, c[0], c[2]), [q * k for q in lin('#b0a695')], bevel=.022)
                        else: m.box(sz, c, [q * k for q in lin('#b0a695')], bevel=.022)
                x += w
            z += h
    stones(-W, W, 0, H, -D); stones(-W, W, 0, H, D)
    stones(-D, D, 0, H, 0, side=-1); stones(-D, D, 0, H, 0, side=1)
    for y in (-D - .03, D + .03):   # obok predora
        for k in range(11):
            a = math.pi * (k + .5) / 11
            x, z = -math.cos(a) * (T + .1), TH - T * .55 + math.sin(a) * (T * .55 + .1)
            m.box((.17, .14, .24), (x, y, z), '#cbbfa9', rot=(0, math.atan2(math.cos(a) * -1 * .55, math.sin(a)), 0), bevel=.02)
        for s in (-1, 1):
            for k in range(3): m.box((.22, .14, .2), (s * (T + .1), y, .1 + k * .215), '#cbbfa9', bevel=.02)
    m.box((W * 2 + .24, D * 2 + .24, .12), (0, 0, H + .04), WOOD_D, bevel=.03)
    # Ometan osmerokoten stolp
    m.cyl(1.16, .84, 2.5, (0, .05, H + .08), '#f0e4cc', n=8, rot=(0, 0, math.pi / 8), var=.015)
    for k in range(8):
        a = math.pi / 8 + k * math.pi / 4
        p = Vector((math.cos(a) * 1.16, math.sin(a) * 1.16 + .05, H + .08)); q = Vector((math.cos(a) * .84, math.sin(a) * .84 + .05, H + 2.58)); d = q - p
        m.box((.1, .1, d.length), (p + q) / 2, WOOD_D, rot=(0, math.atan2(math.hypot(d.x, d.y), d.z), math.atan2(d.y, d.x)), bevel=.02)
    m.cyl(1.0, 1.0, .1, (0, .05, H + 2.55), WOOD_D, n=8, rot=(0, 0, math.pi / 8), bevel=.02)
    # Streha s skodlami
    rows = 7
    for i in range(rows):
        k = i / rows; r0 = 1.22 * (1 - k) + .05; z = H + 2.62 + k * 1.35; cnt = max(6, int(22 * (1 - k)))
        m.cyl(r0, max(.02, r0 - .24), .27, (0, .05, z), '#8e3b2c', n=16, var=.02)
        for j in range(cnt):
            a = (j + .5 * (i % 2)) * math.tau / cnt
            m.box((.03, r0 * math.tau / cnt * .93, .27), (math.cos(a) * (r0 - .05), math.sin(a) * (r0 - .05) + .05, z + .09), '#c2553d', rot=(0, -.72, a), bevel=.01, var=.17)
    m.ball(.09, (0, .05, H + 4.08), '#e9bd4b', sub=2, smooth=True)
    # Okna in vrata
    def window(a, z, r):
        d = Vector((math.cos(a), math.sin(a))); p = (d.x * r, d.y * r + .05, z)
        m.box((.08, .42, .56), p, WOOD_D, rot=(0, 0, a), bevel=.02)
        m.box((.1, .3, .42), p, '#ffd98a', rot=(0, 0, a), bevel=.01, var=0)
        m.box((.13, .035, .44), p, WOOD_D, rot=(0, 0, a), bevel=0); m.box((.13, .32, .035), p, WOOD_D, rot=(0, 0, a), bevel=0)
        m.box((.2, .5, .06), (d.x * (r + .03), d.y * (r + .03) + .05, z - .32), WOOD, rot=(0, 0, a), bevel=.015)
    window(0, H + 1.3, .93); window(math.pi, H + 1.3, .93); window(math.pi / 2, H + 1.3, .93); window(-math.pi / 2, H + 1.75, .87)
    # Gred kril
    m.cyl(.13, .13, .75, (0, -1.5, 2.15), WOOD_D, n=10, rot=(-math.pi / 2, 0, 0), bevel=.02)
    m.cyl(.26, .2, .16, (0, -1.0, 2.15), STONE, n=12, rot=(math.pi / 2, 0, 0), bevel=.03)
    m.write('mlin', dist=1.1, pull=.45)
    # Krila: nosilec, letve, platno
    random.seed(9); m = M()
    for i in range(4):
        b = len(m.v); L = 1.98
        m.box((.085, .07, L), (0, 0, L / 2), WOOD_D, bevel=.015)
        m.box((.35, .016, L - .5), (.0, .02, .47 + (L - .5) / 2), '#f7efe0' if i % 2 else '#e2574a', bevel=0, var=0)
        for x in (-.18, .18): m.box((.04, .045, L - .46), (x, 0, .45 + (L - .46) / 2), WOOD, bevel=.008)
        for k in range(8): m.box((.39, .045, .035), (0, -.012, .47 + k * (L - .5) / 7), WOOD, bevel=.008)
        rot = Matrix.Rotation(i * math.pi / 2, 3, 'Y')
        for j in range(b, len(m.v)): m.v[j] = rot @ m.v[j]
    m.cyl(.17, .12, .16, (0, .05, 0), '#e9bd4b', n=12, rot=(math.pi / 2, 0, 0), bevel=.03)
    m.write('mlin_krila', ground=False, dist=.3, pull=.45, ao=.6)


def small():
    m = M()   # Zastavica (izhodišče = rob luknje)
    m.cyl(.022, .018, 2.3, (0, 0, -.38), '#f4f4ef', n=8, smooth=True, var=0)
    for z in (.3, .75): m.cyl(.0235, .023, .2, (0, 0, z), '#d8443a', n=8, smooth=True, var=0)
    m.ball(.045, (0, 0, 1.94), '#e9bd4b', sub=2, smooth=True)
    m.write('palica_zastave', ao=.2)
    bm = bmesh.new(); m = M(); nx = 12; grid = []
    for i in range(nx + 1):
        x = i / nx; hh = .3 * (1 - x * .55)
        grid.append([bm.verts.new((.02 + x * .85, 0, .33 - hh * .5 + hh * 1.0 * (j / 3) - .33 + .3)) for j in range(4)])
    for i in range(nx):
        for j in range(3): bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    m.add(bm, '#ffffff', mat=1, smooth=True, sway=lambda c: max(0, c.x), var=0)
    m.write('zastava', ao=0, ground=False)
    m = M()   # Klop
    for x in (-.62, .62):
        m.box((.09, .5, .07), (x, 0, .42), '#40464d'); m.box((.08, .08, .44), (x, -.2, .22), '#40464d'); m.box((.08, .08, .44), (x, .2, .22), '#40464d')
        m.box((.07, .06, .55), (x, .27, .68), '#40464d', rot=(-.22, 0, 0))
    for k in range(4): m.box((1.7, .11, .05), (0, -.2 + k * .135, .48), WOOD, bevel=.015, var=.12)
    for k in range(3): m.box((1.7, .045, .12), (0, .27 + k * .035, .62 + k * .15), WOOD, rot=(-.22, 0, 0), bevel=.015, var=.12)
    m.write('klop', dist=.6)
    m = M()   # Svetilka
    m.cyl(.16, .1, .16, (0, 0, 0), '#2f353c', n=10, bevel=.02); m.cyl(.045, .035, 2.1, (0, 0, .1), '#2f353c', n=8, smooth=True)
    m.cyl(.09, .14, .1, (0, 0, 2.15), '#2f353c', n=8); m.cyl(.11, .15, .32, (0, 0, 2.25), [3.0, 1.9, .8], n=8, var=0)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2; m.cyl(.014, .014, .34, (math.cos(a) * .145, math.sin(a) * .145, 2.24), '#2f353c', n=4)
    m.cyl(.22, .03, .2, (0, 0, 2.57), '#2f353c', n=8); m.ball(.04, (0, 0, 2.79), '#2f353c', sub=1)
    m.write('svetilka', dist=.3, ao=.6)
    m = M()   # Plotič (dolžina 2 m vzdolž x)
    for z in (.28, .58): m.box((2.0, .045, .09), (0, .03, z), '#efe9dc', bevel=.012)
    for k in range(7):
        x = -.857 + k * .2857; m.box((.13, .04, .74), (x, -.01, .37), '#f7f2e7', bevel=.012, var=.05); m.cyl(.092, .002, .1, (x, -.01, .74), '#f7f2e7', n=4, rot=(0, 0, math.pi / 4), var=.05)
    m.write('plot', dist=.5)
    m = M()   # Palica (glava pri izhodišču, kaže v -z Godota = +y)
    m.box((.46, .13, .15), (-.1, 0, .085), '#c9d0d6', bevel=.035, seg=2); m.box((.44, .03, .11), (-.1, .07, .085), '#3c4650', bevel=.008); m.box((.03, .1, .012), (0, -.01, .166), '#e2574a', bevel=0)
    tilt = (.0, -.2, 0)
    m.cyl(.024, .019, 1.5, (-.3, 0, .1), '#dfe4e8', n=8, rot=tilt, smooth=True); m.cyl(.042, .036, .62, (-.3 - math.sin(.2) * 1.45, 0, .1 + math.cos(.2) * 1.45), '#2b2f36', n=10, rot=tilt, smooth=True)
    m.write('palica', ao=.5, dist=.4)
    m = M()   # Odbijač (polmer 0,34, višina 0,55)
    m.cyl(.3, .3, .12, (0, 0, 0), '#3b4250', n=24, bevel=.02); m.cyl(.27, .27, .3, (0, 0, .1), '#f5f1e6', n=24, smooth=False)
    bm = bmesh.new(); R, q = .275, .075; A, B = 24, 8
    vs = [[bm.verts.new(((R + q * math.cos(b * math.tau / B)) * math.cos(a * math.tau / A), (R + q * math.cos(b * math.tau / B)) * math.sin(a * math.tau / A), .17 + q * math.sin(b * math.tau / B))) for b in range(B)] for a in range(A)]
    for a in range(A):
        for b in range(B): bm.faces.new((vs[a][b], vs[(a + 1) % A][b], vs[(a + 1) % A][(b + 1) % B], vs[a][(b + 1) % B]))
    m.add(bm, '#e8483d', smooth=True, var=0)
    m.cyl(.33, .2, .13, (0, 0, .38), '#e8483d', n=24, bevel=.03); m.cyl(.13, .1, .05, (0, 0, .5), '#ffd34d', n=5, bevel=.01)
    m.write('odbijac', dist=.3)

    m = M()   # Stebriček na stezi (polmer 0,3, višina 0,5)
    m.cyl(.3, .29, .07, (0, 0, 0), '#4a5563', n=24, bevel=.015); m.cyl(.27, .265, .4, (0, 0, .05), '#f4efe2', n=24)
    for z in (.13, .29): m.cyl(.276, .274, .085, (0, 0, z), '#2f7fc4', n=24, var=0)
    m.cyl(.3, .24, .08, (0, 0, .43), '#2f7fc4', n=24, bevel=.02, var=0)
    m.write('steber', dist=.3)
    random.seed(21); m = M()   # Korito z rožami (2 x 2 m, višina 0,5)
    for a in range(4):
        r = a * math.pi / 2; ca, sa = math.cos(r), math.sin(r)
        for k in range(3): m.box((1.96, .1, .145), (-sa * .94, ca * .94, .09 + k * .155), WOOD, rot=(0, 0, r), bevel=.014, var=.14)
        m.box((2.0, .2, .05), (-sa * .9, ca * .9, .485), '#c79158', rot=(0, 0, r), bevel=.014)
        m.box((.17, .17, .54), (ca * .92 - sa * .92, sa * .92 + ca * .92, .26), WOOD_D, bevel=.02)
    m.box((1.8, 1.8, .1), (0, 0, .4), '#4b3523', bevel=0)
    m.crown([((0, 0, .62), .42), ((.45, .4, .5), .28), ((-.45, .42, .52), .3), ((.45, -.42, .52), .3), ((-.44, -.42, .5), .28)], '#5f9a3c', count=230, size=.13, center=(0, 0, .2), seed=3)
    for i in range(60):
        x, y = random.uniform(-.75, .75), random.uniform(-.75, .75); q = max(abs(x), abs(y))
        m.ball(.055, (x, y, .98 - q * .42 + random.uniform(-.05, .05)), random.choice(['#ff6f91', '#ffd34d', '#ffffff', '#ff6f91']), sub=1, sway=.3, var=.1)
    m.write('korito', dist=.6)
    m = M()   # Drsna zapornica (1,3 x 0,4 m, višina 0,52)
    m.box((1.3, .4, .44), (0, 0, .25), '#f4efe2', bevel=.03, var=0)
    for k in range(4): m.box((.17, .412, .452), (-.49 + k * .327, 0, .25), '#e2574a', bevel=.03, var=0)
    m.box((1.34, .44, .07), (0, 0, .49), '#3b4250', bevel=.02)
    m.write('drsnik', dist=.3)


JOBS = {
    'drevo_a': lambda: tree('drevo_a', 1, '#78b145'), 'drevo_b': lambda: tree('drevo_b', 4, '#8fbf4d', h=2.1, blobs=6, r=.9, spread=.85),
    'breza': lambda: tree('breza', 7, '#a6c957', h=3.3, blobs=6, r=.78, spread=.62, bark='#e6e0d4'),
    'smreka': lambda: spruce('smreka', 2), 'smreka_m': lambda: spruce('smreka_m', 6, 3.2, .95),
    'grm': lambda: bush('grm', 3, '#6fa83f'), 'grm_cvet': lambda: bush('grm_cvet', 5, '#5f9a3c', '#f58fb0'),
    'skala_a': lambda: rock('skala_a', 2, [((0, 0, .22), .5, (1.2, .9, .8)), ((.55, .25, .1), .26, (1, 1, .8))]),
    'skala_b': lambda: rock('skala_b', 9, [((0, 0, .12), .3, (1, 1.2, .7)), ((-.34, .1, .07), .17, (1, 1, .8)), ((.12, -.36, .05), .13, (1, 1, .8))]),
    'roze_bele': lambda: flowers('roze_bele', 1, '#ffffff'), 'roze_rdece': lambda: flowers('roze_rdece', 2, '#ef5350'),
    'roze_modre': lambda: flowers('roze_modre', 3, '#8b7cf0'), 'roze_rumene': lambda: flowers('roze_rumene', 4, '#ffcf3d', '#c77d22'),
    'travica': tuft, 'mlin': windmill, 'drobno': small,
}
for s in list(bpy.data.objects): bpy.data.objects.remove(s)
os.makedirs(OUT, exist_ok=True)
for k, f in JOBS.items():
    if not only or k in only: f()
