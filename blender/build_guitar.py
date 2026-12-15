"""Fretwell acoustic, built part by part. 1 unit = 10 cm. Axis = Z, front faces -Y.
Run inside Blender with ROOT set to the project folder."""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector

TEX = os.path.join(ROOT, "blender", "textures"); os.makedirs(TEX, exist_ok=True)
pi = math.pi

# ------------------------------------------------------------------ scene
old = bpy.data.scenes.get("Fretwell")
if old:
    for o in list(old.objects): bpy.data.objects.remove(o, do_unlink=True)
    sc = old
else:
    sc = bpy.data.scenes.new("Fretwell")
bpy.context.window.scene = sc
for m in [m for m in bpy.data.meshes if m.users == 0]: bpy.data.meshes.remove(m)
for m in [m for m in bpy.data.materials if m.name.startswith("FW_")]: bpy.data.materials.remove(m)
for i in [i for i in bpy.data.images if i.name.startswith("fw_")]: bpy.data.images.remove(i)

# ------------------------------------------------------------------ textures
def vnoise(h, w, fy, fx, seed):
    g = np.random.default_rng(seed).random((fy, fx))
    y = np.arange(h) / h * fy; x = np.arange(w) / w * fx
    y0 = y.astype(int); x0 = x.astype(int)
    ty = y - y0; tx = x - x0
    ty = (ty*ty*(3-2*ty))[:, None]; tx = (tx*tx*(3-2*tx))[None, :]
    y1 = (y0+1) % fy; x1 = (x0+1) % fx
    a = g[np.ix_(y0, x0)]; b = g[np.ix_(y0, x1)]; c = g[np.ix_(y1, x0)]; d = g[np.ix_(y1, x1)]
    return (a*(1-tx)+b*tx)*(1-ty) + (c*(1-tx)+d*tx)*ty

def mix(a, b, t): return a + (b-a)*t[..., None]
C = lambda *c: np.array(c, float)/255

def save(name, rgb):
    h, w, _ = rgb.shape
    img = bpy.data.images.new("fw_"+name, w, h)
    px = np.ones((h, w, 4), np.float32); px[..., :3] = np.clip(rgb, 0, 1)
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = os.path.join(TEX, name+".png"); img.file_format = 'PNG'; img.save()
    return img

def tex_spruce():
    h, w = 2048, 1024
    u = np.linspace(0, 1, w)[None, :].repeat(h, 0)
    warp = (vnoise(h, w, 3, 3, 1)-.5)*.018 + (vnoise(h, w, 9, 6, 2)-.5)*.004
    g = (u + warp)*92 + 6*vnoise(1, w, 1, 7, 3)
    s = g % 1
    late = np.clip(1-np.abs(s-.82)/.2, 0, 1)**1.4
    amp = np.random.default_rng(4).random(140)[np.clip(g.astype(int), 0, 139)]*.6+.4
    silk = vnoise(h, w, 10, 420, 5)
    bear = vnoise(h, w, 150, 10, 6)*vnoise(h, w, 6, 6, 7)
    tone = vnoise(h, w, 2, 9, 8)
    c = mix(C(253, 240, 212), C(246, 226, 186), tone*.7)
    c = mix(c, C(214, 172, 116), late*amp*.5)
    c = mix(c, C(252, 238, 206), np.clip(silk-.55, 0, 1)*.5)
    c = mix(c, C(255, 244, 216), np.clip(bear-.45, 0, 1)*.7)
    return save("spruce", c)

def tex_rosewood():
    h, w = 2048, 1024
    u = np.linspace(0, 1, w)[None, :].repeat(h, 0)
    warp = (vnoise(h, w, 2, 4, 11)-.5)*1.7 + (vnoise(h, w, 5, 7, 12)-.5)*.35
    g = u*7 + warp*1.5
    band = .5+.5*np.sin(g*2*pi); band2 = .5+.5*np.sin(g*2*pi*3.3+1)
    streak = vnoise(h, w, 5, 260, 13); pores = vnoise(h, w, 70, 480, 14)
    c = mix(C(112, 58, 36), C(62, 28, 20), band**1.4*.85)
    c = mix(c, C(34, 15, 13), (band2**5)*.75)
    c = mix(c, C(146, 82, 48), np.clip(streak-.5, 0, 1)*.55)
    c = mix(c, C(28, 12, 10), np.clip(pores-.74, 0, 1)*2.2)
    return save("rosewood", c)

def tex_mahogany():
    h, w = 1024, 512
    u = np.linspace(0, 1, w)[None, :].repeat(h, 0)
    g = u*5 + (vnoise(h, w, 2, 3, 21)-.5)*1.3
    band = .5+.5*np.sin(g*2*pi)
    pores = vnoise(h, w, 46, 260, 22); rib = vnoise(h, w, 3, 40, 23)
    c = mix(C(150, 86, 52), C(116, 60, 36), band*.6+rib*.3)
    c = mix(c, C(70, 32, 20), np.clip(pores-.7, 0, 1)*1.9)
    return save("mahogany", c)

def tex_ebony():
    h, w = 1024, 256
    st = vnoise(h, w, 4, 70, 31); po = vnoise(h, w, 60, 130, 32)
    c = mix(C(44, 31, 27), C(70, 46, 36), np.clip(st-.45, 0, 1)*1.2)
    c = mix(c, C(20, 14, 13), np.clip(po-.68, 0, 1)*2)
    return save("ebony", c)

def tex_tortoise():
    h = w = 512
    n = vnoise(h, w, 7, 7, 41)*.6+vnoise(h, w, 17, 17, 42)*.3+vnoise(h, w, 40, 40, 43)*.1
    c = mix(C(172, 84, 28), C(88, 32, 17), np.clip((n-.38)*4, 0, 1))
    c = mix(c, C(34, 14, 12), np.clip((n-.53)*7, 0, 1))
    return save("tortoise", c)

SHELL = [C(34, 112, 112), C(92, 170, 158), C(176, 214, 196), C(206, 170, 176), C(70, 96, 140), C(44, 140, 120)]
def shell(h, w, f, seed):
    n = vnoise(h, w, max(2, int(f*h/w)), f, seed)*.65 + vnoise(h, w, max(2, int(f*3*h/w)), f*3, seed+1)*.35
    t = np.clip((n-.15)/.7, 0, .999)*(len(SHELL)-1); i = t.astype(int); fr = t-i
    P = np.array(SHELL+[SHELL[-1]]); return P[i]*(1-fr[..., None])+P[i+1]*fr[..., None]

def tex_rosette():
    """v runs outward across the rosette, u runs around it."""
    h, w = 128, 2048
    c = np.zeros((h, w, 3)); cream = C(244, 228, 194); ink = C(30, 18, 16)
    sh = shell(h, w, 90, 51)
    tiles = (np.arange(w) % 64) < 2
    for y in range(h):
        v = y/h
        if   v < .06: r = ink
        elif v < .13: r = cream
        elif v < .19: r = ink
        elif v < .26: r = cream
        elif v < .31: r = ink
        elif v < .69: r = sh[y].copy(); r[tiles] = ink
        elif v < .74: r = ink
        elif v < .81: r = cream
        elif v < .87: r = ink
        elif v < .94: r = cream
        else: r = ink
        c[y] = r
    return save("rosette", c)

def tex_shell(): return save("shell", shell(256, 256, 9, 61))

T = dict(spruce=tex_spruce(), rosewood=tex_rosewood(), mahogany=tex_mahogany(), ebony=tex_ebony(),
         tortoise=tex_tortoise(), rosette=tex_rosette(), shell=tex_shell())

# ------------------------------------------------------------------ materials
def lin(c): return tuple(((x/255)/12.92 if x/255 <= .04045 else ((x/255+.055)/1.055)**2.4) for x in c)
def mat(name, color=None, tex=None, rough=.4, metal=0, coat=0, coat_r=.08):
    m = bpy.data.materials.new("FW_"+name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    if tex:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = T[tex]
        m.node_tree.links.new(t.outputs[0], b.inputs["Base Color"])
    else:
        b.inputs["Base Color"].default_value = (*lin(color), 1); m.diffuse_color = (*lin(color), 1)
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = coat_r
    m.use_backface_culling = True
    return m
M = dict(
    spruce=mat("Spruce", tex="spruce", rough=.42, coat=.7, coat_r=.12),
    spruce_raw=mat("SpruceRaw", tex="spruce", rough=.85),
    rosewood=mat("Rosewood", tex="rosewood", rough=.35, coat=.8, coat_r=.08),
    rosewood_raw=mat("RosewoodRaw", tex="rosewood", rough=.85),
    mahogany=mat("Mahogany", tex="mahogany", rough=.45, coat=.35, coat_r=.25),
    ebony=mat("Ebony", tex="ebony", rough=.5),
    tortoise=mat("Tortoise", tex="tortoise", rough=.25, coat=1, coat_r=.05),
    rosette=mat("Rosette", tex="rosette", rough=.25, coat=.8),
    shell=mat("Shell", tex="shell", rough=.2, coat=.8),
    ivory=mat("Ivory", (250, 241, 218), rough=.35, coat=.4),
    bone=mat("Bone", (240, 229, 203), rough=.5),
    ink=mat("Ink", (26, 17, 15), rough=.4),
    brass=mat("Brass", (214, 170, 98), rough=.24, metal=1),
    fret=mat("FretWire", (222, 214, 198), rough=.22, metal=1),
    bronze=mat("Bronze", (222, 178, 124), rough=.35, metal=1),
    steel=mat("Steel", (214, 212, 206), rough=.28, metal=1),
)

# ------------------------------------------------------------------ mesh helpers
def make(name, parts, angle=35, recalc=True):
    """parts: list of (verts, faces, uvs, material key)."""
    V, F, UV, MI, keys = [], [], [], [], []
    for v, f, uv, k in parts:
        o = len(V); V += [tuple(map(float, p)) for p in v]; UV += [tuple(map(float, p)) for p in uv]
        if k not in keys: keys.append(k)
        for q in f: F.append([i+o for i in q]); MI.append(keys.index(k))
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F)
    for k in keys: me.materials.append(M[k])
    me.polygons.foreach_set("material_index", MI)
    uvl = me.uv_layers.new(name="UVMap")
    li = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", li)
    uvl.data.foreach_set("uv", np.array(UV, np.float32)[li].ravel())
    if recalc:
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(angle)); me.update()
    stale = bpy.data.objects.get(name)            # an orphan with our name would force a .001 suffix
    if stale and not stale.users_scene: bpy.data.objects.remove(stale)
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob

def bevel(ob, w, seg=3, ang=40):
    b = ob.modifiers.new("Bevel", "BEVEL"); b.width = w; b.segments = seg
    b.limit_method = 'ANGLE'; b.angle_limit = math.radians(ang); b.harden_normals = True
    return ob

PLANAR = lambda p: (p[0]/2, p[2]/5)          # front-on wood projection
def loft(rings, uv=PLANAR, closed=True, caps=True, loop=False):
    n = len(rings[0]); V = [p for r in rings for p in r]; F = []
    R = len(rings)
    for i in range(R if loop else R-1):
        a, b = i*n, ((i+1) % R)*n
        for j in range(n if closed else n-1):
            k = (j+1) % n; F.append([a+j, a+k, b+k, b+j])
    if caps and not loop:
        F.append(list(range(n))[::-1]); F.append([(R-1)*n+j for j in range(n)])
    return V, F, [uv(p) for p in V]

def prism(outline, f0, f1, uv=PLANAR):
    """outline 2D -> solid between two mapping functions."""
    n = len(outline); V = [f0(p) for p in outline]+[f1(p) for p in outline]
    F = [list(range(n)), [n+i for i in range(n)][::-1]]+[[i, n+i, n+(i+1) % n, (i+1) % n] for i in range(n)]
    return V, F, [uv(p) for p in V]

def lathe(profile, org, axis, n=24, uv=lambda p: (p[0], p[2])):
    """profile: list of (radius, height) along axis."""
    ax = Vector(axis).normalized(); t = ax.orthogonal().normalized(); b = ax.cross(t); o = Vector(org)
    return loft([[tuple(o+ax*h+(t*math.cos(a)+b*math.sin(a))*max(r, 1e-4)) for a in np.linspace(0, 2*pi, n, endpoint=False)]
                 for r, h in profile], uv)

def tube(path, r, n=6):
    P = [Vector(p) for p in path]; rings = []; up = Vector((1, 0, 0))
    for i, p in enumerate(P):
        d = (P[min(i+1, len(P)-1)]-P[max(i-1, 0)]).normalized()
        s = (up - d*up.dot(d)); s = s.normalized() if s.length > .05 else d.orthogonal().normalized(); q = d.cross(s)
        rings.append([tuple(p+(s*math.cos(a)+q*math.sin(a))*r) for a in np.linspace(0, 2*pi, n, endpoint=False)])
    return loft(rings, lambda p: (p[0], p[2]))

def spline(pts, n):
    """periodic cubic through pts, n samples evenly spaced by arc length"""
    P = np.array(pts, float); m = len(P)
    d = np.linalg.norm(np.roll(P, -1, 0)-P, axis=1)**.5; t = np.concatenate([[0], np.cumsum(d)])
    A = np.zeros((m, m)); B = np.zeros((m, 2))
    for i in range(m):
        h0, h1 = d[i-1], d[i]
        A[i, i-1] += h0; A[i, i] += 2*(h0+h1); A[i, (i+1) % m] += h1
        B[i] = 6*((P[(i+1) % m]-P[i])/h1-(P[i]-P[i-1])/h0)
    S = np.linalg.solve(A, B)
    q = np.linspace(0, t[-1], 4000, endpoint=False); i = np.clip(np.searchsorted(t, q, 'right')-1, 0, m-1)
    h = d[i][:, None]; a = (q-t[i])[:, None]; b = h-a; j = (i+1) % m
    X = S[i]*b**3/(6*h)+S[j]*a**3/(6*h)+(P[i]/h-S[i]*h/6)*b+(P[j]/h-S[j]*h/6)*a
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(X, -1, 0)-X, axis=1))])
    k = np.linspace(0, L[-1], n, endpoint=False); Xc = np.vstack([X, X[:1]])
    return np.stack([np.interp(k, L, Xc[:, c]) for c in (0, 1)], 1)

ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(min(1, max(0, (x-a)/(b-a))))

# ------------------------------------------------------------------ key dimensions
NUT, SADDLE, SCALE = 3.577, -2.873, 6.45
HOLE = np.array([0, -1.43]); RH = .51
half = [(.62, -.055), (1.13, -.34), (1.405, -.83), (1.43, -1.2), (1.325, -1.60), (1.215, -1.98), (1.32, -2.38),
        (1.61, -2.82), (1.85, -3.26), (1.925, -3.68), (1.84, -4.14), (1.50, -4.60), (.86, -4.89)]
ctrl = [(0, 0)]+half+[(0, -4.98)]+[(-x, z) for x, z in half[::-1]]
N = 176
OUT = spline(ctrl, N); OUT[0] = (0, 0); OUT[N//2, 0] = 0
tan = np.roll(OUT, -1, 0)-np.roll(OUT, 1, 0); tan /= np.linalg.norm(tan, axis=1)[:, None]
NRM = np.stack([-tan[:, 1], tan[:, 0]], 1)
if np.sum(NRM*(OUT-[0, -2.5])) < 0: NRM = -NRM
ARC = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(OUT, -1, 0)-OUT, axis=1))])
depth = lambda z: .88+.18*(-z/4.98)
_d = OUT-HOLE; _th = np.arctan2(_d[:, 0], _d[:, 1]); _o = np.argsort(_th); _R = np.hypot(_d[:, 0], _d[:, 1])
def top_h(x, z):
    r = math.hypot(x, z-HOLE[1]); R = np.interp(math.atan2(x, z-HOLE[1]), _th[_o], _R[_o], period=2*pi)
    t = min(1, max(0, (r-RH)/(R-RH))); return .02*(1-t*t)
def back_d(x, z):
    r = math.hypot(x, z-HOLE[1]); R = np.interp(math.atan2(x, z-HOLE[1]), _th[_o], _R[_o], period=2*pi)
    return .10*(1-min(1, r/R)**2.4)
inset = lambda d: OUT-NRM*d
book = lambda p: (abs(p[0])/2, p[2]/5)

# ------------------------------------------------------------------ soundboard
def plate(inner, outer, yf, nr):
    rings = []
    for i in range(nr+1):
        t = i/nr; P = inner*(1-t)+outer*t
        rings.append([(x, yf(x, z), z) for x, z in P])
    return rings
th = np.arctan2(OUT[:, 0], OUT[:, 1]-HOLE[1])
hole_pts = HOLE+RH*np.stack([np.sin(th), np.cos(th)], 1)
outer = inset(.01)
f = loft(plate(hole_pts, outer, lambda x, z: -top_h(x, z), 12), book, caps=False)
b = loft(plate(hole_pts, outer, lambda x, z: -top_h(x, z)+.03, 5), book, caps=False)
rim = loft([[(x, -top_h(x, z), z) for x, z in hole_pts], [(x, -top_h(x, z)+.03, z) for x, z in hole_pts]], book, caps=False)
edge = loft([[(x, 0, z) for x, z in outer], [(x, .03, z) for x, z in outer]], book, caps=False)
make("Soundboard", [(*f, "spruce"), (*b, "spruce_raw"), (*rim, "spruce_raw"), (*edge, "spruce_raw")])

# the parts above are open shells stitched by position, so weld before fixing normals
def weld(name):
    me = bpy.data.objects[name].data; bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(35))
weld("Soundboard")

# ------------------------------------------------------------------ back
c0 = HOLE[None].repeat(N, 0)+(OUT-HOLE)*.004
bo = loft(plate(c0, outer, lambda x, z: depth(z)+back_d(x, z)*1.0, 10), book)
bi = loft(plate(c0, outer, lambda x, z: depth(z)+back_d(x, z)-.03, 6), book)
be = loft([[(x, depth(z)+back_d(x, z), z) for x, z in outer], [(x, depth(z)+back_d(x, z)-.03, z) for x, z in outer]], book, caps=False)
# drop the big end cap on the outer ring, keep the tiny centre cap
bo = (bo[0], bo[1][:-1], bo[2]); bi = (bi[0], bi[1][:-1], bi[2])
strip = []
for z in np.linspace(-4.9, -.07, 24):
    y = depth(z)+back_d(0, z)+.004; strip.append([(-.035, y-.01, z), (-.035, y, z), (.035, y, z), (.035, y-.01, z)])
make("Back", [(*bo, "rosewood"), (*bi, "rosewood_raw"), (*be, "rosewood_raw")]); weld("Back")
bpy.data.objects["Back"].data.update()
make("BackStrip", [(*loft(strip, lambda p: (p[0]*4, p[2]*.8)), "ivory")])

# ------------------------------------------------------------------ sides
def side(off, k, yy):
    rings = []
    for y in yy:
        P = inset(off); rings.append([(x, y*(depth(z)-.02)+.01, z) for x, z in P]+[(P[0][0], y*(depth(0)-.02)+.01, P[0][1])])
    V, F, _ = loft(rings, closed=False, caps=False); n = N+1
    U = [(.15+.18*(i//n)/max(1, len(yy)-1)*2, ARC[i % n]/5) for i in range(len(V))]
    return V, F, U, k
yy = np.linspace(0, 1, 5)
so, si = side(.004, "rosewood", yy), side(.032, "rosewood_raw", yy)
n1 = N+1; last = (len(yy)-1)*n1
V = so[0]+si[0]; U = so[2]+si[2]; o2 = len(so[0])
rimF = [[j, j+1, o2+j+1, o2+j] for j in range(N)]+[[last+j, last+j+1, o2+last+j+1, o2+last+j] for j in range(N)]
make("Sides", [so, si, ([V[i] for i in range(len(V))], rimF, U, "rosewood_raw")]); weld("Sides")

# ------------------------------------------------------------------ binding + purfling
def sweep(profile, yf):
    """profile: (outward, height above plate) around the outline"""
    rings = []
    for i in range(N):
        rings.append([(OUT[i, 0]+NRM[i, 0]*o, yf(OUT[i, 1], h), OUT[i, 1]+NRM[i, 1]*o) for o, h in profile])
    return loft(rings, loop=True)
prof = [(-.05, -.05), (-.05, .004), (-.04, .010), (-.004, .010), (.006, .004), (.010, -.006), (.010, -.085), (-.006, -.085)]
front = lambda z, h: -h
rear = lambda z, h: depth(z)+h
def purf(a, b, h, k, yf): return (*sweep([(-a, h-.012), (-a, h), (-b, h), (-b, h-.012)], yf), k)
make("BindingFront", [(*sweep(prof, front), "ivory"), purf(.063, .05, .009, "ink", front), purf(.093, .063, .0085, "shell", front), purf(.104, .093, .009, "ink", front)])
for i, p in enumerate(bpy.data.objects["BindingFront"].data.uv_layers[0].data): pass
make("BindingBack", [(*sweep(prof, rear), "ivory"), purf(.06, .05, .012, "ink", rear)])

# ------------------------------------------------------------------ rosette
A = np.linspace(0, 2*pi, 129)
V, F, U = [], [], []
for i, a in enumerate(A):
    for j, r in enumerate((.548, .548, .70, .70)):
        x, z = HOLE[0]+r*math.sin(a), HOLE[1]+r*math.cos(a)
        V.append((x, -top_h(x, z)-(.003 if j in (1, 2) else -.01), z)); U.append((i/128, 0 if j < 2 else 1))
for i in range(128):
    for j in range(3): q = i*4+j; F.append([q, q+1, q+5, q+4])
make("Rosette", [(V, F, U, "rosette")], angle=60)

# ------------------------------------------------------------------ pickguard
R0 = .715
arc = [(R0*math.cos(a), HOLE[1]+R0*math.sin(a)) for a in np.radians(np.linspace(38, -84, 26))]
def bez(p0, p1, p2, p3, n):
    t = np.linspace(0, 1, n+1)[1:, None]; p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3))
    return [tuple(q) for q in (1-t)**3*p0+3*(1-t)**2*t*p1+3*(1-t)*t*t*p2+t**3*p3]
e = arc[-1]
out = bez(e, (.12, -2.44), (.42, -2.60), (.70, -2.56), 12)+bez((.70, -2.56), (1.02, -2.51), (1.10, -2.18), (.99, -1.82), 12)+bez((.99, -1.82), (.90, -1.50), (.74, -1.24), arc[0], 12)
pg = arc+out[:-1]
bevel(make("Pickguard", [(*prism(pg, lambda p: (p[0], -top_h(*p)-.002+.01, p[1]), lambda p: (p[0], -.034, p[1]), lambda p: (p[0]*.7, p[2]*.7)), "tortoise")]), .008, 2)

# ------------------------------------------------------------------ neck (with heel), follows headstock tilt past the nut
TILT = math.radians(14); ZH = NUT+.055
def head(x, s, k): return (x, s*math.sin(TILT)-k*math.cos(TILT)+.0, ZH+s*math.cos(TILT)+k*math.sin(TILT))
fw = lambda z: .44+(.563-.44)*(NUT-z)/NUT       # fretboard width
def hw(s):                                         # headstock half width
    return .222+.128*ss(.0, .42, s)-.012*math.sin(pi*min(1, max(0, (s-.42)/1.0)))+.018*ss(1.1, 1.7, s)
J = 28
def dsec(w, d, p, taper):
    """half-round section: from (-w/2,0) round the back to (w/2,0)"""
    r = []
    for a in np.linspace(0, pi, J):
        c, s = math.cos(a), math.sin(a); y = d*abs(s)**(2/p); x = -w/2*math.copysign(abs(c)**(2/2.3), c)
        r.append((x*(1-taper*y/max(d, .01)), y))
    return r
rings = []
for z in np.concatenate([np.linspace(-.0, .62, 22), np.linspace(.75, NUT, 26)]):
    h = 1-ss(0, .62, z)
    d = .212+.028*(1-z/NUT)+.64*h**2.1
    rings.append([(x, y, z) for x, y in dsec(fw(z), d, 2.15+1.1*h+2.6*ss(NUT-.42, NUT, z), .42*h)])
for s in np.linspace(.02, .36, 8):
    t = ss(0, .34, s)
    rings.append([head(x, s, -y) for x, y in dsec(2*(hw(s)+.004-.022*ss(.6, 1, t)), .212-.075*t, 4.75+1.5*t, 0)])
nk = loft(rings, lambda p: (.25+p[0]*.4+p[1]*.25, p[2]/3))
cap = [(-.2, .872, 0), (.2, .872, 0)]
make("Neck", [(*nk, "mahogany")], angle=50)

# ------------------------------------------------------------------ headstock
side_s = np.linspace(.0, 1.78, 30)
right = [(hw(s), s) for s in side_s]
crown = bez(right[-1], (right[-1][0]-.005, 1.86), (.27, 1.845), (.19, 1.90), 10)+bez((.19, 1.90), (.12, 1.95), (.06, 1.975), (0, 1.975), 8)
R = right+crown; hs = R+[(-x, s) for x, s in R[-2::-1]]
huv = lambda p: (.25+p[0]*.5, p[2]/3)
bevel(make("Headstock", [(*prism(hs, lambda p: head(p[0], p[1], -.145), lambda p: head(p[0], p[1], 0), huv), "mahogany")]), .022, 3)
bevel(make("Faceplate", [(*prism(hs, lambda p: head(p[0], p[1], 0), lambda p: head(p[0], p[1], .022), lambda p: (.1+p[0]*.5, p[2]/5)), "rosewood")]), .007, 2)

# wordmark
cu = bpy.data.curves.new("Wordmark", "FONT"); cu.body = "Fretwell"; cu.font = bpy.data.fonts.load(os.path.join(ROOT, "blender", "Milonga.ttf"), check_existing=True)
cu.align_x = 'CENTER'; cu.size = .175; cu.extrude = .0015; cu.resolution_u = 4
tmp = bpy.data.objects.new("tmp", cu); sc.collection.objects.link(tmp); bpy.context.view_layer.update()
me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(tmp)
V = [head(v.co.x, 1.60+v.co.y, .0235+v.co.z) for v in me.vertices]
make("Wordmark", [(V, [list(p.vertices) for p in me.polygons], [(v.co.x*2, v.co.y*2) for v in me.vertices], "ivory")])

# ------------------------------------------------------------------ fretboard, frets, inlays, nut
FB = .068
crownf = lambda x: FB-(x*x)/(2*4.06)
ZE = -.852
rings = []
for z in np.linspace(ZE, NUT, 30):
    w = fw(z)/2; xs = np.linspace(-w, w, 9)
    rings.append([(-w, 0, z)]+[(x, -crownf(x)+(.004 if abs(x) >= w-1e-6 else 0), z) for x in xs]+[(w, 0, z)])
make("Fretboard", [(*loft(rings, lambda p: (p[0]*.9+.5, p[2]/3)), "ebony")], angle=50)
fz = lambda n: NUT-SCALE*(1-2**(-n/12))
parts = []
for n in range(1, 21):
    z = fz(n); w = fw(z)/2-.004; sec = []
    for x in np.linspace(-w, w, 7):
        base = crownf(x); drop = .006 if abs(x) > w-1e-6 else 0
        sec.append([(x, -(base-.004), z-.0135)]+[(x, -(base+(.0125-drop)*math.sin(a)), z-.0135*math.cos(a)) for a in np.linspace(.3, pi-.3, 5)]+[(x, -(base-.004), z+.0135)])
    parts.append((*loft(sec), "fret"))
make("Frets", parts, angle=70)
parts = []
for n in (3, 5, 7, 9, 12, 15, 17, 19):
    z = (fz(n)+fz(n-1))/2
    for x in ((-.11, .11) if n == 12 else (0,)):
        parts.append((*lathe([(.034, 0), (.034, crownf(x)+.0012), (.0002, crownf(x)+.0014)], (x, 0, z), (0, -1, 0), 24, lambda p: (p[0]*3+p[2]*.37, p[2]*3)), "shell"))
make("Inlays", parts)
w = .224
bevel(make("Nut", [(*prism([(-w, 0), (w, 0), (w, .094), (.1, .102), (-.1, .102), (-w, .094)], lambda p: (p[0], -p[1], NUT), lambda p: (p[0], -p[1]*.985, NUT+.052)), "bone")]), .006, 2)

# ------------------------------------------------------------------ bridge, saddle, pins
BZ = -2.95
rings = []
for x in np.concatenate([[-.782, -.775], np.linspace(-.75, .75, 41), [.775, .782]]):
    a = abs(x); e_ = .035*ss(.74, .785, a)
    zt = BZ+.155-.05*ss(.36, .60, a)-e_; zb = BZ-.115-.085*(1-ss(.26, .56, a))-.035*(1-(min(a, .34)/.34)**2)+e_
    h = .078-.036*ss(.38, .60, a)-.02*ss(.74, .785, a); r = min(.025, h*.5)
    base = lambda z: -top_h(x, z)
    rings.append([(x, base(zb)+.012, zb), (x, base(zb)-h+r, zb), (x, base(zb)-h+r*.3, zb+r*.3), (x, base(zb)-h, zb+r), (x, base(zt)-h, zt-r), (x, base(zt)-h+r*.3, zt-r*.3), (x, base(zt)-h+r, zt), (x, base(zt)+.012, zt)])
make("Bridge", [(*loft(rings, lambda p: (p[2]*.6, p[0]*.5)), "ebony")], angle=50)
sl = lambda x: SADDLE-.028*(-x/.37)*.6
S0 = .145
bevel(make("Saddle", [(*prism([(-.36, .05), (.36, .05), (.36, S0-.014), (.2, S0-.004), (0, S0), (-.2, S0-.004), (-.36, S0-.014)],
     lambda p: (p[0], -p[1], sl(p[0])-.016), lambda p: (p[0], -p[1], sl(p[0])+.016)), "bone")]), .005, 2)
PX = [(-2.5+i)*.108 for i in range(6)]; PZ = -3.075
parts = []
for x in PX:
    o = (x, -top_h(x, PZ)-.076, PZ)
    parts.append((*lathe([(.018, -.16), (.024, 0), (.034, .004), (.036, .014), (.031, .027), (.018, .035), (.001, .037)], o, (0, -1, 0), 20), "ivory"))
    parts.append((*lathe([(.012, .03), (.012, .0378), (.0002, .038)], o, (0, -1, 0), 12), "ink"))
make("BridgePins", parts, angle=50)

# ------------------------------------------------------------------ tuning pegs
SP = [.46, .92, 1.38]; PXH = .205
def rbox(c, sx, ss_, sk, k):
    V = []; r = .025
    o = [(sx/2-r+r*math.cos(a), ss_/2-r+r*math.sin(a), 1, 1) for a in np.linspace(0, pi/2, 5)]
    q = [(x, y) for x, y, *_ in o]+[(-x, y) for x, y, *_ in o[::-1]]+[(-x, -y) for x, y, *_ in o]+[(x, -y) for x, y, *_ in o[::-1]]
    rr = [(1, 0), (1, sk*.7), (.95, sk*.9), (.82, sk)]
    return loft([[head(c[0]+x*m, c[1]+y*m, -.145-kk) for x, y in q] for m, kk in rr])
nH = Vector(head(0, 0, 1))-Vector(head(0, 0, 0))
parts = []
for sd in (-1, 1):
    for s in SP:
        o = head(sd*PXH, s, .022)
        parts.append((*lathe([(.062, -.004), (.062, .010), (.052, .018), (.040, .020)], o, nH, 24), "brass"))
        parts.append((*lathe([(.031, 0), (.031, .05), (.024, .066), (.024, .092), (.031, .106), (.031, .128), (.026, .134), (.001, .134)], o, nH, 20), "brass"))
        parts.append((*rbox((sd*PXH, s), .17, .21, .085, "brass"), "brass"))
        sh = head(sd*(PXH+.06), s, -.185); ax = (sd, 0, 0)
        parts.append((*lathe([(.030, 0), (.030, .05), (.018, .06), (.018, .205), (.028, .21), (.030, .235)], sh, ax, 16), "brass"))
        # button: rounded shield
        b0 = Vector(sh)+Vector((sd*.235, 0, 0)); up = Vector(head(0, 1, 0))-Vector(head(0, 0, 0)); rings = []
        for t in (1-np.cos(np.linspace(.12, pi, 18)))/2:
            q0 = 2*t-1; e0 = math.sqrt(max(0, 1-q0*q0))**.82+.0008
            rings.append([tuple(b0+Vector((sd*.205*t, 0, 0))+up*.104*e0*(1+.16*q0)*math.cos(q)+nH*.036*e0*(1-.12*q0)*math.sin(q)) for q in np.linspace(0, 2*pi, 28, endpoint=False)])
        parts.append((*loft(rings), "ivory"))
make("TuningPegs", parts, angle=45)

# ------------------------------------------------------------------ strings
order = [(-1, SP[0]), (-1, SP[1]), (-1, SP[2]), (1, SP[2]), (1, SP[1]), (1, SP[0])]
gauge = [.0100, .0085, .0072, .0060, .0048, .0042]
for i in range(6):
    xn = (-2.5+i)*.072; xs = PX[i]; r = gauge[i]; sd, s = order[i]
    sh_ = S0-.014*(abs(xs)/.36)**2+r*.6; nh = .102+r*.5
    pin = (xs, -top_h(xs, PZ)-.078, PZ+.03)
    P = [(xs, -top_h(xs, PZ)-.05, PZ+.02), pin, (xs, -sh_+.004, sl(xs)-.018), (xs, -sh_, sl(xs))]
    a = np.array(P[-1]); b = np.array((xn, -nh, NUT+.01))
    P += [tuple(a+(b-a)*t) for t in np.linspace(0, 1, 25)[1:]]
    P.append((xn, -nh+.008, NUT+.05))
    post = Vector(head(sd*PXH, s, .022)); U1 = Vector((1, 0, 0)); U2 = (Vector(head(0, 1, 0))-Vector(head(0, 0, 0)))
    rp = .026+r; sgn = -sd  # wind so the string meets the inner face of the post
    a0 = math.pi if sd > 0 else 0
    for q in np.linspace(0, 2.6*2*pi, 40):
        P.append(tuple(post+nH*(.088-.0036*q*.35*1.6)+U1*rp*math.cos(a0+sd*q*1)+U2*rp*math.sin(a0+sd*q*1)))
    make(f"String_{i+1}", [(*tube(P, r, 7), "bronze" if i < 4 else "steel")], angle=80)

# paper label on the inside of the back
def text(body, size, at):
    cu = bpy.data.curves.new("t", "FONT"); cu.body = body; cu.font = bpy.data.fonts.load(os.path.join(ROOT, "blender", "Milonga.ttf"), check_existing=True)
    cu.align_x = 'CENTER'; cu.size = size; cu.resolution_u = 3
    o = bpy.data.objects.new("t", cu); sc.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    return [at(v.co) for v in me.vertices], [list(p.vertices) for p in me.polygons], [(0, 0)]*len(me.vertices), "ink"
LY, LZ = depth(-1.43)+.064, -1.46
ell = lambda a, b: [(a*math.cos(t), LZ+b*math.sin(t)) for t in np.linspace(0, 2*pi, 48, endpoint=False)]
make("Label", [(*prism(ell(.40, .27), lambda p: (p[0], LY+.006, p[1]), lambda p: (p[0], LY, p[1])), "bone"),
     text("Fretwell", .165, lambda c: (c.x, LY-.002, LZ+.01+c.y)), text("made to be played", .062, lambda c: (c.x, LY-.002, LZ-.11+c.y))], recalc=False)

# ------------------------------------------------------------------ end pin, label, braces
make("EndPin", [(*lathe([(.05, -.03), (.05, .01), (.032, .03), (.032, .07), (.06, .10), (.062, .12), (.045, .14), (.001, .145)], (0, .5, -4.975), (0, 0, -1), 24), "ivory")], angle=50)
def brace(p0, p1, w, h, lo=.25):
    p0, p1 = np.array(p0), np.array(p1); d = (p1-p0)/np.linalg.norm(p1-p0); q = np.array([-d[1], d[0]]); rings = []
    for t in np.linspace(0, 1, 17):
        c = p0+(p1-p0)*t; hh = h*(lo+(1-lo)*ss(0, .22, t)*ss(0, .22, 1-t)); y0 = .0305-top_h(*c)
        rings.append([(c[0]+q[0]*a, y0+hh*b, c[1]+q[1]*a) for a, b in ((-w, 0), (-w, .6), (-w*.45, 1), (w*.45, 1), (w, .6), (w, 0))])
    return (*loft(rings, lambda p: (p[0]*.5+p[1], p[2]/5)), "spruce_raw")
make("Braces", [
    brace((-1.12, -.72), (1.12, -.72), .05, .17), brace((-1.02, -1.15+.0), (1.48, -4.15), .038, .17), brace((1.02, -1.15), (-1.48, -4.15), .038, .17),
    brace((-.62, -3.02), (.48, -3.82), .026, .10), brace((-.95, -3.52), (.22, -4.36), .026, .10),
    brace((.83, -2.55), (1.45, -2.88), .022, .07), brace((1.0, -2.98), (1.62, -3.36), .022, .07),
    brace((-.83, -2.55), (-1.45, -2.88), .022, .07), brace((-1.0, -2.98), (-1.62, -3.36), .022, .07),
    brace((-.62, -2.93), (.62, -2.93), .14, .03, .8)])
print(len(sc.objects), "objects", sum(len(o.data.polygons) for o in sc.objects if o.type == 'MESH'), "faces")

# ------------------------------------------------------------------ face directions (the web viewer skips faces that point away)
def face(name, key, sign):
    """make every mostly front/back-facing polygon of a material point towards sign * Y"""
    me = bpy.data.objects[name].data; bm = bmesh.new(); bm.from_mesh(me); bm.normal_update()
    idx = [i for i, m in enumerate(me.materials) if m == M[key]]
    bad = [f for f in bm.faces if f.material_index in idx and abs(f.normal.y) > .7 and f.normal.y*sign < 0]
    bmesh.ops.reverse_faces(bm, faces=bad); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(35))
for args in (("Soundboard", "spruce", -1), ("Soundboard", "spruce_raw", 1), ("Back", "rosewood", 1), ("Back", "rosewood_raw", -1), ("Label", "bone", -1), ("Label", "ink", -1)): face(*args)
for nm, k, sg in (("Soundboard", "spruce", -1), ("Back", "rosewood", 1), ("Label", "bone", -1)):
    me = bpy.data.objects[nm].data; i = list(me.materials).index(M[k])
    assert sum(p.normal.y*p.area for p in me.polygons if p.material_index == i)*sg > 0, nm+" faces the wrong way"

# ------------------------------------------------------------------ export
for o in bpy.data.objects: o.select_set(False)
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, "blender", "guitar_raw.glb"), export_format='GLB', use_active_scene=True,
    export_apply=True, export_lights=False, export_cameras=False, export_animations=False, export_yup=True)
bpy.data.libraries.write(os.path.join(ROOT, "blender", "fretwell_guitar.blend"), {sc}, fake_user=True, compress=True, path_remap='RELATIVE_ALL')
