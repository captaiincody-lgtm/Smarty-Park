"""Build every 3D model in Smarty Park with Blender (bpy) and export assets/models/smartypark.gltf.json
(standard glTF 2.0 JSON with embedded buffers; three.js GLTFLoader reads it directly).

Run with Blender's Python module:   pip install bpy   (Blender 5.0, Python 3.11)
    python tools/blender/build_models.py
or inside Blender:                   blender -b -P tools/blender/build_models.py

Conventions
- Blender is Z-up; glTF/three.js is Y-up. Characters face Blender -Y (= three.js +Z, toward the camera).
- Each asset is a top-level Empty (Player, Hat_party, Ride_tramp, School, ...). The game clones them by name.
- Materials are named M_<hex> (toon colour), MT_<hex>_<alpha> (see-through), MG_<hex> (shiny gold)
  and BodyColor (recoloured by the player's chosen colour). The game builds toon materials from these names.
- Nodes the game animates: Rig, Head, ArmL/ArmR, LegL/LegR, EyeL/EyeR, Mouth, MouthO, Tuft,
  HatAnchor/FaceAnchor/BackAnchor, Prop, WingL/WingR, CapeFlap, TrampMat, SwingPivot0/1, SwingSeat0/1,
  MerryRot, MerrySeat, SeesawPivot, SeesawSeat, Duck, CoasterCart, Bell, QMark, BWingL/BWingR.
"""
import bpy, bmesh, math, json, os
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = math.radians
bpy.ops.wm.read_factory_settings(use_empty=True)
COL = bpy.context.scene.collection

# ------------------------------------------------------------------ helpers
MATS = {}
def _lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def mat(hexcol, alpha=1.0, gold=False, name=None):
    hexcol = hexcol.lstrip('#').lower()
    key = name or (f'MG_{hexcol}' if gold else f'MT_{hexcol}_{int(alpha*100)}' if alpha < 1 else f'M_{hexcol}')
    if key in MATS: return MATS[key]
    m = bpy.data.materials.new(key); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    rgb = [_lin(int(hexcol[i:i+2], 16) / 255) for i in (0, 2, 4)]
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = .35 if gold else .6
    b.inputs['Metallic'].default_value = .7 if gold else 0
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: m.blend_method = 'BLEND'
    MATS[key] = m; return m
BODY = mat('3b82f6', name='BodyColor')

def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); COL.objects.link(o); o.parent = parent; o.location = loc; return o

def obj_from_bm(name, bm, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, sharp=None, sub=0):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if m is not None and not me.materials: me.materials.append(m)
    o = bpy.data.objects.new(name, me); COL.objects.link(o); o.parent = parent; o.location = loc; o.rotation_euler = rot
    if smooth:
        for p in me.polygons: p.use_smooth = True
        if sharp: me.set_sharp_from_angle(angle=R(sharp))
    if sub:
        md = o.modifiers.new('sub', 'SUBSURF'); md.levels = sub; md.render_levels = sub
    return o

def sphere(name, r, m, parent=None, loc=(0, 0, 0), scale=(1, 1, 1), seg=24, rings=14, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    return obj_from_bm(name, bm, m, parent, loc, rot)

def capsule(name, r, length, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), seg=16, rings=12, taper=1.0):
    """Capsule along Z, top at z=0 going down to z=-length (handy for limbs hanging from a pivot)."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    for v in bm.verts:
        if v.co.z > 0: v.co.z -= r
        else:
            v.co.z -= length - r; v.co.x *= taper; v.co.y *= taper
    return obj_from_bm(name, bm, m, parent, loc, rot)

def cyl(name, r1, r2, h, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), seg=24, caps=True, bevel=0.0, sharp=40):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r1, radius2=r2, depth=h)
    if bevel:
        edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > R(50)]
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=3, affect='EDGES', profile=.5)
    return obj_from_bm(name, bm, m, parent, loc, rot, sharp=sharp)

def box(name, size, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.04, seg=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size) * .45), segments=seg, affect='EDGES', profile=.5)
    return obj_from_bm(name, bm, m, parent, loc, rot, sharp=40)

def cone(name, r, h, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), seg=24):
    return cyl(name, r, 0, h, m, parent, loc, rot, seg, sharp=50)

def torus(name, R0, r, m, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), seg=40, rseg=10, arc=2 * math.pi):
    bm = bmesh.new(); rows = []; full = arc >= 2 * math.pi - 1e-6; n = seg if full else seg + 1
    for i in range(n):
        a = arc * i / seg; c = Vector((math.cos(a), math.sin(a), 0)); row = []
        for j in range(rseg):
            b = 2 * math.pi * j / rseg; row.append(bm.verts.new(c * (R0 + r * math.cos(b)) + Vector((0, 0, r * math.sin(b)))))
        rows.append(row)
    for i in range(seg if full else seg):
        a, b2 = rows[i], rows[(i + 1) % n]
        for j in range(rseg): bm.faces.new((a[j], a[(j + 1) % rseg], b2[(j + 1) % rseg], b2[j]))
    return obj_from_bm(name, bm, m, parent, loc, rot)

def tube(name, pts, r, m, parent=None, loc=(0, 0, 0), radii=None, closed=False, res=4, smooth_curve=True, caps=True):
    cu = bpy.data.curves.new(name + '_cu', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res
    cu.use_fill_caps = caps; cu.resolution_u = 10
    sp = cu.splines.new('NURBS' if smooth_curve else 'POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*p, 1); sp.points[i].radius = radii[i] if radii else 1.0
    sp.use_cyclic_u = closed; sp.use_smooth = True
    if smooth_curve: sp.order_u = min(4, len(pts)); sp.use_endpoint_u = not closed
    return _convert(name, cu, m, parent, loc)

def text(name, body, size, m, parent=None, loc=(0, 0, 0), rot=(R(90), 0, 0), extrude=.04):
    cu = bpy.data.curves.new(name + '_txt', 'FONT'); cu.body = body; cu.size = size; cu.extrude = extrude
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.bevel_depth = .008; cu.bevel_resolution = 1
    return _convert(name, cu, m, parent, loc, rot)

def blob(name, balls, m, parent=None, loc=(0, 0, 0), res=.1, thresh=.6):
    mb = bpy.data.metaballs.new(name + '_mb'); mb.resolution = res; mb.render_resolution = res; mb.threshold = thresh
    for (x, y, z, r) in balls:
        e = mb.elements.new(); e.co = (x, y, z); e.radius = r
    return _convert(name, mb, m, parent, loc)

def _convert(name, data, m, parent, loc, rot=(0, 0, 0)):
    tmp = bpy.data.objects.new(name + '_tmp', data); COL.objects.link(tmp)
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg)); bpy.data.objects.remove(tmp)
    me.name = name; me.materials.clear(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); COL.objects.link(o); o.parent = parent; o.location = loc; o.rotation_euler = rot; return o

class Batch:
    """Collect many small parts into ONE mesh (fewer draw calls), with a material slot per colour."""
    def __init__(s): s.bm = bmesh.new(); s.mats = []
    def _slot(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def add(s, make, m, matrix):
        before = set(s.bm.faces); make(s.bm, matrix); idx = s._slot(m)
        for f in s.bm.faces:
            if f not in before: f.material_index = idx; f.smooth = True
    def cube(s, size, m, loc, rotz=0, rot=None):
        mx = Matrix.Translation(loc) @ (rot.to_matrix().to_4x4() if rot else Matrix.Rotation(rotz, 4, 'Z')) @ Matrix.Diagonal((*size, 1))
        s.add(lambda bm, M: bmesh.ops.create_cube(bm, size=1, matrix=M), m, mx)
    def cyl(s, r1, r2, h, m, loc, seg=10, rot=None):
        mx = Matrix.Translation(loc) @ (rot.to_matrix().to_4x4() if rot else Matrix())
        s.add(lambda bm, M: bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=r2, depth=h, matrix=M), m, mx)
    def ball(s, r, m, loc, seg=10, scale=(1, 1, 1)):
        mx = Matrix.Translation(loc) @ Matrix.Diagonal((*scale, 1))
        s.add(lambda bm, M: bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2 + 1), radius=r, matrix=M), m, mx)
    def rod(s, a, b, r, m, seg=8):
        a, b = Vector(a), Vector(b); d = b - a; q = Vector((0, 0, 1)).rotation_difference(d.normalized())
        s.cyl(r, r, d.length, m, (a + b) / 2, seg, q)
    def done(s, name, parent=None, loc=(0, 0, 0), sharp=None):
        me = bpy.data.meshes.new(name); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(m)
        if sharp: me.set_sharp_from_angle(angle=R(sharp))
        o = bpy.data.objects.new(name, me); COL.objects.link(o); o.parent = parent; o.location = loc; return o

def rod(name, a, b, r, m, parent=None, seg=12):
    a, b = Vector(a), Vector(b); d = b - a
    o = cyl(name, r, r, d.length, m, parent, (a + b) / 2, seg=seg, sharp=60)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); return o

# palette
PINK, SUN, SKY, GRAPE, TANG, LIME, INK, WHITE = 'ff5fa2', 'ffd23f', '4cc3ff', '8b5cf6', 'ff8a3d', '5fd35a', '2b2350', 'ffffff'
SKIN, BLACK, CHEEK, RED, WOOD, DKWOOD = 'fff1dc', '1f1a3a', 'ff9fb8', 'ef4444', 'a0612e', '6b3f1d'

# ------------------------------------------------------------------ PLAYER
# Head is slimmer than v1 (0.84 wide instead of 1.1) so it clears swing chains; hats sit on HatAnchor above the eyes.
HEAD_A = (.42, .40, .47)  # head semi-axes x, y, z
def head_r(z):            # horizontal radius of the head at height z (head-local)
    return HEAD_A[0] * math.sqrt(max(0, 1 - (z / HEAD_A[2]) ** 2))

def build_player():
    P = empty('Player'); rig = empty('Rig', (0, 0, 1.3), P); body = empty('BodyRoot', (0, 0, -1.3), rig)
    sk = mat(SKIN)
    torso = sphere('Torso', 1, BODY, body, (0, 0, 1.4), (.25, .2, .5))
    sphere('Belly', 1, mat('ffffff', .35), torso, (0, -.085, -.05), (.16, .12, .28))
    star = text('Badge', '★', .22, mat(SUN), torso, (0, -.198, .14), extrude=.02)  # fallback glyph handled below
    cyl('Neck', .075, .085, .18, sk, body, (0, 0, 1.93), seg=12)
    H = empty('Head', (0, 0, 2.43), body)
    sphere('HeadMesh', 1, sk, H, (0, 0, 0), HEAD_A, seg=32, rings=20)
    for side, x in (('L', -.15), ('R', .15)):
        e = empty('Eye' + side, (x, -.362, .06), H)
        sphere('EyeBall' + side, 1, mat(BLACK), e, (0, 0, 0), (.055, .03, .085), seg=16, rings=10)
        sphere('EyeShine' + side, .022, mat(WHITE), e, (.018, -.026, .03), seg=8, rings=6)
        sphere('Cheek' + side, 1, mat(CHEEK, .9), H, (x * 1.7, -.318, -.07), (.075, .03, .05), seg=12, rings=8)
    tube('Mouth', [(-.12, -.355, -.1), (-.06, -.38, -.155), (0, -.388, -.17), (.06, -.38, -.155), (.12, -.355, -.1)], .022, mat(BLACK), H)
    mo = sphere('MouthO', 1, mat('b3123c'), H, (0, -.375, -.14), (.06, .03, .07), seg=14, rings=8)
    tuft = empty('Tuft', (0, 0, .44), H)
    tube('TuftCurl', [(0, 0, 0), (.03, -.02, .12), (-.03, -.05, .2), (-.08, 0, .16), (-.05, .03, .1)], .028, mat(INK), tuft,
         radii=[1.2, 1, .9, .7, .5])
    empty('HatAnchor', (0, 0, .27), H); empty('FaceAnchor', (0, 0, 0), H)
    empty('BackAnchor', (0, .2, 1.78), body)
    for side, x in (('L', -.3), ('R', .3)):
        a = empty('Arm' + side, (x, 0, 1.78), body)
        capsule('ArmMesh' + side, .075, .72, BODY, a, (0, 0, 0), taper=.85)
        sphere('Hand' + side, .105, sk, a, (0, 0, -.76), seg=16, rings=10)
        if side == 'R': empty('HoldR', (0, -.04, -.8), a)      # where held snacks and drinks attach
        l = empty('Leg' + side, (x * .45, 0, .95), body)
        capsule('LegMesh' + side, .085, .8, BODY, l, (0, 0, 0), taper=.9)
        shoe = box('Shoe' + side, (.19, .3, .14), mat(INK), l, (0, -.05, -.84), bevel=.065)
        box('Sole' + side, (.2, .31, .04), mat(WHITE), l, (0, -.05, -.905), bevel=.018)
    return P

# ------------------------------------------------------------------ COSMETICS (origin = anchor)
def cap_shell(name, m, parent, cut=-.03, grow=1.06):
    """Ellipsoid shell matching the head, kept above `cut` (anchor-local), so it covers the top but never the eyes."""
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=18, radius=1)
    bmesh.ops.scale(bm, vec=Vector((HEAD_A[0] * grow, HEAD_A[1] * grow, HEAD_A[2] * grow)), verts=bm.verts)
    bmesh.ops.translate(bm, vec=Vector((0, 0, -.27)), verts=bm.verts)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < cut], context='VERTS')
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.025)
    return obj_from_bm(name, bm, m, parent)

def build_cosmetics():
    out = []
    # party hat — base sits at anchor+.12 where the head is narrower than the cone
    h = empty('Hat_party'); g = empty('PartyTilt', (0, 0, 0), h); g.rotation_euler = (R(-6), R(12), 0)
    cone('PartyCone', .27, .72, mat(PINK), g, (0, 0, .48))
    for i, z in enumerate((.24, .42, .6)): torus(f'PartyStripe{i}', .27 * (1 - (z - .12) / .72) + .004, .018, mat(SUN), g, (0, 0, z), seg=28, rseg=6)
    blob('PartyPom', [(0, 0, 0, .09), (.05, 0, .03, .07), (-.04, .03, .02, .07), (0, -.04, .04, .07)], mat(SUN), g, (0, 0, .86), res=.03)
    out.append(h)
    # crown
    h = empty('Hat_crown'); gold = mat('ffcc00', gold=True)
    cyl('CrownBand', .375, .37, .2, gold, h, (0, 0, .07), seg=32, caps=False)
    torus('CrownRim', .375, .025, gold, h, (0, 0, -.03), seg=32, rseg=6)
    for i in range(6):
        a = i / 6 * 2 * math.pi; x, y = math.sin(a) * .36, -math.cos(a) * .36
        cone(f'CrownSpike{i}', .07, .2, gold, h, (x, y, .26), seg=8)
        sphere(f'CrownBead{i}', .035, gold, h, (x, y, .37), seg=10, rings=6)
    sphere('CrownGem', .05, mat('e11d48'), h, (0, -.38, .08), (1, .5, 1.2), seg=12)
    out.append(h)
    # cowboy hat
    h = empty('Hat_cowboy'); br = mat('b8742f')
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=.8, radius2=.8, depth=.035)
    for v in bm.verts: v.co.z += .16 * (abs(v.co.x) / .8) ** 3      # curled-up sides
    obj_from_bm('CowBrim', bm, br, h, (0, 0, .02))
    cyl('CowCrown', .36, .3, .34, br, h, (0, 0, .2), seg=32, bevel=.06)
    box('CowDent', (.08, .3, .04), mat('8a5322'), h, (0, 0, .37), bevel=.015)
    cyl('CowBand', .365, .36, .07, mat('3b2412'), h, (0, 0, .07), seg=32)
    out.append(h)
    # propeller cap
    h = empty('Hat_prop'); cap_shell('PropCap', mat(SKY), h)
    box('PropVisor', (.4, .22, .03), mat(RED), h, (0, -.39, -.01), (R(-12), 0, 0), bevel=.012)
    cyl('PropStem', .025, .025, .14, mat(INK), h, (0, 0, .26))
    pr = empty('Prop', (0, 0, .34), h)
    for i in range(2):
        b = box(f'PropBlade{i}', (.55, .1, .015), mat(PINK if i else SUN), pr, (0, 0, 0), bevel=.007)
        b.rotation_euler = (R(12 if i else -12), 0, R(90 * i))
        b.location = (.27 * math.cos(R(90 * i)) * 0, 0, 0)
    sphere('PropHub', .045, mat(RED), pr, seg=12)
    out.append(h)
    # chef hat
    h = empty('Hat_chef'); wh = mat('fafafa')
    cyl('ChefBand', .37, .36, .28, wh, h, (0, 0, .09), seg=32, bevel=.02)
    blob('ChefPuff', [(0, 0, .35, .36), (.18, .1, .38, .3), (-.18, .08, .38, .3), (.05, -.18, .37, .3), (-.06, .15, .45, .28)], wh, h, res=.06)
    out.append(h)
    # viking helmet
    h = empty('Hat_viking'); cap_shell('VikingCap', mat('9ca3af', gold=True), h, cut=-.05)
    torus('VikingRim', .385, .035, mat(DKWOOD), h, (0, 0, -.035), seg=32, rseg=8)
    for i in range(10):
        a = i / 10 * 2 * math.pi; sphere(f'VikingStud{i}', .022, mat('e5e7eb'), h, (math.sin(a) * .42, -math.cos(a) * .4, -.035), seg=8, rings=6)
    for s in (-1, 1):
        tube(f'VikingHorn{"LR"[s>0]}', [(s * .33, 0, .05), (s * .55, 0, .12), (s * .66, 0, .34), (s * .6, 0, .52)], .085,
             mat('fff4dc'), h, radii=[1, .8, .5, .12])
    out.append(h)
    # faces (origin = head centre)
    h = empty('Face_shades'); fr = mat(PINK)
    for s in (-1, 1):
        box(f'Lens{s}', (.2, .025, .13), mat('111111'), h, (s * .15, -.408, .065), bevel=.05)
        box(f'Frame{s}', (.23, .02, .16), fr, h, (s * .15, -.398, .065), bevel=.06)
        tube(f'Temple{s}', [(s * .25, -.39, .08), (s * .38, -.26, .08), (s * .42, -.05, .06)], .013, fr, h)
    box('Bridge', (.1, .02, .03), fr, h, (0, -.41, .1), bevel=.01)
    out.append(h)
    h = empty('Face_stache'); br = mat('7a4a24')
    for s in (-1, 1):
        tube(f'Stache{s}', [(0, -.4, -.035), (s * .07, -.405, -.06), (s * .15, -.39, -.05), (s * .2, -.36, -.0), (s * .17, -.365, .03)],
             .032, br, h, radii=[1.1, 1.2, 1, .7, .4])
    out.append(h)
    h = empty('Face_nose'); sphere('ClownNose', .075, mat('ff2244'), h, (0, -.43, -.015), seg=16, rings=10)
    sphere('NoseShine', .02, mat(WHITE), h, (.025, -.49, .02), seg=8, rings=6)
    out.append(h)
    # backs (origin = BackAnchor on the torso's back)
    h = empty('Back_cape'); fl = empty('CapeFlap', (0, 0, 0), h)
    bm = bmesh.new(); W, L, nx, nz = .62, 1.1, 8, 12; vs = []
    for j in range(nz + 1):
        row = []; z = -L * j / nz; w = W * (.75 + .25 * j / nz)
        for i in range(nx + 1):
            x = -w / 2 + w * i / nx; y = .05 + .05 * math.cos((i / nx - .5) * math.pi) + .03 * (j / nz)
            row.append(bm.verts.new((x, y, z)))
        vs.append(row)
    for j in range(nz):
        for i in range(nx): bm.faces.new((vs[j][i], vs[j][i + 1], vs[j + 1][i + 1], vs[j + 1][i]))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.02)
    obj_from_bm('CapeCloth', bm, mat('e11d48'), fl)
    text('CapeStar', '*', .5, mat(SUN), fl, (0, .14, -.45), rot=(R(90), 0, R(180)), extrude=.01)
    torus('CapeCollar', .2, .035, mat(SUN), h, (0, -.12, .02), seg=24, rseg=6, arc=math.pi, rot=(0, 0, 0))
    out.append(h)
    h = empty('Back_pack')
    box('PackBody', (.5, .26, .6), mat(TANG), h, (0, .12, -.3), bevel=.1)
    box('PackPocket', (.36, .1, .24), mat(SUN), h, (0, .27, -.42), bevel=.05)
    for s in (-1, 1): tube(f'PackStrap{s}', [(s * .16, .02, -.02), (s * .17, -.2, .05), (s * .18, -.25, -.3), (s * .16, -.05, -.55)], .03, mat('c2410c'), h)
    out.append(h)
    h = empty('Back_wings'); wm = mat('ffb6e1', .82)
    for side, s in (('L', -1), ('R', 1)):
        w = empty('Wing' + side, (s * .06, .06, -.15), h)
        sphere(f'WingTop{side}', 1, wm, w, (s * .3, .05, .12), (.3, .02, .22), seg=20, rings=10).rotation_euler = (0, R(s * -25), 0)
        sphere(f'WingLow{side}', 1, wm, w, (s * .22, .05, -.15), (.2, .02, .15), seg=16, rings=8).rotation_euler = (0, R(s * 30), 0)
        sphere(f'WingDot{side}', .05, mat(WHITE), w, (s * .32, .075, .14), seg=8, rings=6)
    out.append(h)
    return out

# ------------------------------------------------------------------ SIGNS (shown while a ride is locked)
def padlock(parent, loc, s=1.0):
    g = empty('Padlock', loc, parent); g.scale = (s, s, s)
    box('LockBody', (.34, .12, .28), mat('ffcc00', gold=True), g, (0, 0, 0), bevel=.05)
    torus('LockShackle', .11, .03, mat('9ca3af', gold=True), g, (0, 0, .14), (R(90), 0, 0), seg=20, rseg=8, arc=math.pi)
    sphere('Keyhole', .035, mat(INK), g, (0, -.065, .02), seg=8, rings=6)
    return g

def build_sign(key, title):
    S = empty('Sign_' + key)
    cyl('Post', .08, .09, 1.5, mat(DKWOOD), S, (0, .05, .75), seg=12)
    box('Board', (2.9, .14, 1.35), mat(WHITE), S, (0, 0, 1.75), bevel=.08)
    box('BoardTrim', (3.05, .1, 1.5), mat(GRAPE), S, (0, .04, 1.75), bevel=.09)
    text('Title', title.upper(), .32 if len(title) < 13 else .26, mat(INK), S, (0, -.09, 2.0))
    text('Sub', 'WIN A QUIZ TO UNLOCK!', .16, mat('e11d48'), S, (.18, -.09, 1.5))
    padlock(S, (-1.12, -.1, 1.5), .7)
    return S

# ------------------------------------------------------------------ RIDES
def build_tramp():
    T = empty('Ride_tramp')
    torus('TrampFrame', 2.0, .14, mat(PINK), T, (0, 0, .85), seg=56, rseg=12)
    torus('TrampPad', 1.85, .09, mat(SUN), T, (0, 0, .87), seg=56, rseg=10)
    m = empty('TrampMat', (0, 0, .84), T)
    cyl('MatDisc', 1.78, 1.78, .05, mat(INK), m, seg=48)
    cyl('MatStar', .55, .55, .055, mat(SUN), m, seg=5)
    b = Batch()
    for i in range(28):
        a = i / 28 * 2 * math.pi; b.rod((math.cos(a) * 1.76, math.sin(a) * 1.76, .84), (math.cos(a) * 1.95, math.sin(a) * 1.95, .86), .025, mat('9ca3af'))
    for i in range(6):
        a = i / 6 * 2 * math.pi + .3; c, s = math.cos(a), math.sin(a)
        b.rod((c * 1.98, s * 1.98, .8), (c * 2.1, s * 2.1, .02), .07, mat(SKY)); b.ball(.12, mat(SKY), (c * 2.1, s * 2.1, .04), scale=(1, 1, .5))
    b.done('TrampParts', T)
    return T

def build_swing():
    S = empty('Ride_swing'); fm = mat(SKY); b = Batch()
    for x in (-2.4, 2.4):
        b.rod((x, -1.4, 0), (x, 0, 4.5), .12, fm, 12); b.rod((x, 1.4, 0), (x, 0, 4.5), .12, fm, 12)
        b.ball(.16, fm, (x, -1.4, .05), scale=(1, 1, .5)); b.ball(.16, fm, (x, 1.4, .05), scale=(1, 1, .5))
        b.ball(.2, mat(SUN), (x, 0, 4.5))
    b.rod((-2.6, 0, 4.5), (2.6, 0, 4.5), .14, mat(SUN), 16); b.done('SwingFrame', S)
    for i, x in enumerate((-1.15, 1.15)):
        p = empty(f'SwingPivot{i}', (x, 0, 4.4), S); ch = Batch()
        for sx in (-.58, .58):
            for k in range(11):
                z = -.05 - k * .3
                ch.cube((.05, .05 if k % 2 else .16, .2), mat('b8bec8'), (sx, 0, z - .15))
        ch.done(f'SwingChains{i}', p)
        seat = box(f'SwingSeatMesh{i}', (1.35, .5, .12), mat(GRAPE if i == 0 else PINK), p, (0, 0, -3.38), bevel=.05)
        empty(f'SwingSeat{i}', (0, 0, -3.3), p)
    return S

def build_merry():
    M = empty('Ride_merry')
    cyl('MerryBase', .55, .75, .36, mat('6b7280'), M, (0, 0, .18), seg=24, bevel=.04)
    rot = empty('MerryRot', (0, 0, .42), M); cols = [PINK, SUN, SKY, LIME, TANG, GRAPE]
    for i, c in enumerate(cols):
        bm = bmesh.new(); seg = 10; a0 = i * math.pi / 3; vs_b, vs_t = [bm.verts.new((0, 0, -.14))], [bm.verts.new((0, 0, .14))]
        for k in range(seg + 1):
            a = a0 + k / seg * math.pi / 3
            vs_b.append(bm.verts.new((math.cos(a) * 2.4, math.sin(a) * 2.4, -.14))); vs_t.append(bm.verts.new((math.cos(a) * 2.4, math.sin(a) * 2.4, .14)))
        for k in range(1, seg + 1):
            bm.faces.new((vs_t[0], vs_t[k], vs_t[k + 1])); bm.faces.new((vs_b[0], vs_b[k + 1], vs_b[k]))
            bm.faces.new((vs_b[k], vs_b[k + 1], vs_t[k + 1], vs_t[k]))
        obj_from_bm(f'MerryWedge{i}', bm, mat(c), rot, sharp=40)
    torus('MerryRim', 2.4, .09, mat(WHITE), rot, (0, 0, 0), seg=60, rseg=8)
    cyl('MerryPole', .12, .12, 2.4, mat(WHITE), rot, (0, 0, 1.2), seg=16)
    cone('MerryTop', .9, .55, mat(PINK), rot, (0, 0, 2.55), seg=6)
    sphere('MerryBall', .16, mat(SUN), rot, (0, 0, 2.92), seg=14)
    for i in range(6):
        a = i * math.pi / 3 + math.pi / 6; c, s = math.cos(a), math.sin(a)
        tube(f'MerryBar{i}', [(c * .15, s * .15, 2.0), (c * 1.2, s * 1.2, 1.6), (c * 2.05, s * 2.05, .9), (c * 2.1, s * 2.1, .15)], .045, mat(WHITE), rot)
    empty('MerrySeat', (1.75, 0, .14), rot)
    return M

def build_seesaw():
    S = empty('Ride_seesaw')
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=3, radius1=.75, radius2=.12, depth=1.0)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=.06, segments=3, affect='EDGES', profile=.5)
    obj_from_bm('SeesawBase', bm, mat(TANG), S, (0, 0, .5), (0, 0, R(90)), sharp=40)
    p = empty('SeesawPivot', (0, 0, 1.0), S)
    cyl('SeesawAxle', .1, .1, .8, mat('9ca3af'), p, (0, 0, 0), (R(90), 0, 0), seg=12)
    box('SeesawBeam', (6.4, .6, .18), mat(SUN), p, (0, 0, .02), bevel=.06)
    for x in (-2.9, 2.9):
        box(f'Seat{x}', (.85, .72, .12), mat(PINK), p, (x, 0, .16), bevel=.05)
        hb = 2.45 if x > 0 else -2.45
        tube(f'Handle{x}', [(hb, -.25, .08), (hb, -.25, .7), (hb, .25, .7), (hb, .25, .08)], .045, mat(SKY), p, smooth_curve=False)
    empty('SeesawSeat', (2.9, 0, .2), p)
    # Sir Quacks the rubber duck, wearing a top hat, facing the player (+X)
    d = empty('Duck', (-2.95, 0, .55), p); yel = mat('ffe033')
    blob('DuckBody', [(0, 0, 0, .55), (-.28, 0, .12, .35), (.12, 0, -.05, .4)], yel, d, res=.05)
    sphere('DuckHead', .32, yel, d, (.22, 0, .58), seg=20, rings=12)
    sphere('DuckBeak', 1, mat(TANG), d, (.52, 0, .52), (.17, .13, .06), seg=14, rings=8)
    for s in (-1, 1):
        sphere(f'DuckEye{s}', .055, mat(BLACK), d, (.44, s * .14, .66), seg=10, rings=6)
        sphere(f'DuckShine{s}', .018, mat(WHITE), d, (.49, s * .14, .69), seg=6, rings=4)
        sphere(f'DuckWing{s}', 1, mat('f5c400'), d, (-.05, s * .38, .05), (.28, .06, .16), seg=14, rings=8)
    cyl('DuckHatBrim', .26, .26, .03, mat(INK), d, (.2, 0, .86), seg=20)
    cyl('DuckHat', .17, .18, .3, mat(INK), d, (.2, 0, 1.02), seg=20)
    cyl('DuckHatBand', .185, .185, .06, mat(RED), d, (.2, 0, .91), seg=20)
    return S

def build_slide():
    S = empty('Ride_slide'); b = Batch(); pm = mat(GRAPE)
    for x in (-.8, .8):
        for y in (3.0, 1.3): b.rod((x, y, 0), (x, y, 3.6), .1, pm, 12)
    b.done('SlidePosts', S)
    box('SlideDeck', (1.95, 1.95, .2), mat(SUN), S, (0, 2.15, 3.5), bevel=.06)
    rl = Batch()
    for x in (-.88, .88): rl.rod((x, 3.05, 3.6), (x, 3.05, 4.4), .05, mat(SKY)); rl.rod((x, 1.3, 3.6), (x, 1.3, 4.4), .05, mat(SKY)); rl.rod((x, 3.05, 4.4), (x, 1.3, 4.4), .05, mat(SKY))
    rl.rod((-.88, 3.05, 4.4), (.88, 3.05, 4.4), .05, mat(SKY)); rl.done('SlideRails', S)
    cone('SlideRoof', 1.55, 1.0, mat(PINK), S, (0, 2.15, 5.3), (0, 0, R(45)), seg=4)
    for x in (-.85, .85): rod(f'RoofPost{x}', (x, 1.3, 4.4), (x, 1.3, 4.85), .04, mat(SKY), S); rod(f'RoofPostB{x}', (x, 3.0, 4.4), (x, 3.0, 4.85), .04, mat(SKY), S)
    ld = Batch(); lm = mat(TANG)
    for x in (-.45, .45): ld.rod((x, 3.9, 0), (x, 3.1, 3.6), .07, lm, 10)
    for i in range(1, 8):
        t = i / 8; ld.rod((-.45, 3.9 - t * .8, t * 3.6), (.45, 3.9 - t * .8, t * 3.6), .05, lm, 8)
    ld.done('SlideLadder', S)
    # chute: U-shaped channel, straight then flattening at the bottom
    bm = bmesh.new(); prof = [(-.7, .32), (-.66, .05), (-.5, -.03), (0, -.06), (.5, -.03), (.66, .05), (.7, .32)]
    path = []
    for k in range(25):
        t = k / 24; y = 1.2 - t * 5.6; z = 3.5 - 3.05 * t + .45 * t * (1 - t) * 0
        if t > .85: z = .45 + (3.5 - 3.05 * .85 - .45) * (1 - (t - .85) / .15) ** 2
        path.append((y, z))
    rows = []
    for (y, z) in path: rows.append([bm.verts.new((px, y, z + pz)) for (px, pz) in prof])
    for k in range(len(rows) - 1):
        for j in range(len(prof) - 1): bm.faces.new((rows[k][j], rows[k][j + 1], rows[k + 1][j + 1], rows[k + 1][j]))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.07)
    obj_from_bm('SlideChute', bm, mat(PINK), S)
    for x in (-.72, .72): tube(f'ChuteLip{x}', [(x, y, z + .33) for (y, z) in path[::4]], .05, mat(SUN), S)
    return S

# ------------------------------------------------------------------ COASTER (shares its path with the game)
LAYOUT = json.load(open(os.path.join(ROOT, 'data', 'layout.json')))
def coaster_path(n=720):
    c = LAYOUT['coaster']; pts = []
    for i in range(n):        # an oval loop in the Thrill Zone; the station (i=0) is on the side facing the hub
        f = i / n * 2 * math.pi; phi = 1.5 * math.pi + f; m = 1 + .06 * math.sin(2 * f)
        y = c['lo'] + (c['hi'] - c['lo']) / 2 * (1 - math.cos(c['hills'] * f))
        pts.append((c['cx'] + c['rx'] * m * math.sin(phi), y, c['cz'] + c['rz'] * m * math.cos(phi)))   # three.js coords
    return pts
def b3(p): return (p[0], -p[2], p[1])                         # three.js -> Blender

def build_coaster():
    C = empty('Coaster'); pts = coaster_path(); n = len(pts)
    left, right, tang = [], [], []
    for i in range(n):
        a, c = Vector(b3(pts[i - 1])), Vector(b3(pts[(i + 1) % n])); t = (c - a).normalized(); tang.append(t)
        side = t.cross(Vector((0, 0, 1))).normalized(); p = Vector(b3(pts[i]))
        left.append(tuple(p + side * .55)); right.append(tuple(p - side * .55))
    for nm, rail in (('RailL', left), ('RailR', right)):
        tube(nm, rail[::2], .13, mat('ff3d6e'), C, closed=True, smooth_curve=False, res=3)
    spine = [tuple(Vector(b3(p)) - Vector((0, 0, .28))) for p in pts[::2]]
    tube('RailSpine', spine, .1, mat('ff3d6e'), C, closed=True, smooth_curve=False, res=2)
    b = Batch()
    for i in range(0, n, 5):
        p = Vector(b3(pts[i])); t = tang[i]; q = Vector((0, 1, 0)).rotation_difference(Vector((t.x, t.y, t.z)).normalized())
        b.cube((1.3, .22, .08), mat(SUN), p - Vector((0, 0, .14)), rot=q)
    for i in range(0, n, 20):
        p = Vector(b3(pts[i]))
        if p.z > 1.8:
            b.rod((p.x, p.y, 0), (p.x, p.y, p.z - .3), .1, mat(WHITE), 10); b.cyl(.28, .32, .14, mat('d1d5db'), (p.x, p.y, .07), 12)
    b.done('CoasterTies', C)
    # station gate over the start of the track
    st = Vector(b3(pts[0])); inward = Vector((-st.x, -st.y, 0)).normalized(); side = tang[0].cross(Vector((0, 0, 1))).normalized()
    G = empty('CoasterGate', (st.x, st.y, 0), C)
    for s in (-1, 1): cyl(f'GatePost{s}', .16, .18, 5.0, mat(GRAPE), G, tuple(side * s * 1.6 + Vector((0, 0, 2.5))), seg=14)
    gb = box('GateBeam', (3.8, .35, .7), mat(SUN), G, (0, 0, 5.1), bevel=.08)
    gb.rotation_euler = (0, 0, math.atan2(side.y, side.x))
    # cart (moved by the game)
    K = empty('CoasterCart')
    box('CartBody', (1.3, 1.9, .6), mat('ff3d6e'), K, (0, 0, .15), bevel=.18)
    box('CartNose', (1.25, .45, .5), mat(SUN), K, (0, -.95, .3), bevel=.18)
    box('CartBack', (1.2, .2, .7), mat(SUN), K, (0, .78, .6), bevel=.08)
    for s in (-1, 1):
        sphere(f'CartEye{s}', .12, mat(WHITE), K, (s * .25, -1.18, .45), seg=14, rings=8)
        sphere(f'CartPupil{s}', .06, mat(BLACK), K, (s * .25, -1.28, .46), seg=10, rings=6)
        for y in (-.6, .6): cyl(f'Wheel{s}{y}', .18, .18, .12, mat(INK), K, (s * .62, y, -.12), (0, R(90), 0), seg=16)
    tube('CartSmile', [(-.22, -1.2, .2), (0, -1.24, .14), (.22, -1.2, .2)], .03, mat(BLACK), K)
    return C, K, pts

# ------------------------------------------------------------------ SCHOOLHOUSE
def build_school():
    S = empty('School')
    box('Walls', (4.2, 3.4, 3.0), mat('ff6b6b'), S, (0, 0, 1.5), bevel=.06)
    for x in (-2.1, 2.1):
        for y in (-1.7, 1.7): box(f'Corner{x}{y}', (.22, .22, 3.05), mat(WHITE), S, (x, y, 1.52), bevel=.05)
    box('Base', (4.5, 3.7, .25), mat('d1d5db'), S, (0, 0, .12), bevel=.05)
    for s in (-1, 1):
        box(f'Roof{s}', (4.9, 2.3, .18), mat(GRAPE), S, (0, s * .92, 3.8), (R(-38 * s), 0, 0), bevel=.06)
    bm = bmesh.new()
    for x in (-2.1, 2.1):
        v = [bm.verts.new((x, -1.75, 3.0)), bm.verts.new((x, 1.75, 3.0)), bm.verts.new((x, 0, 4.42))]; bm.faces.new(v if x > 0 else v[::-1])
    obj_from_bm('Gables', bm, mat('ff6b6b'), S, smooth=False)
    box('Door', (1.0, .12, 1.65), mat(SUN), S, (0, -1.72, .98), bevel=.06)
    torus('DoorArch', .55, .07, mat(WHITE), S, (0, -1.76, 1.8), (R(90), 0, 0), seg=20, rseg=8, arc=math.pi)
    sphere('Knob', .07, mat('ffcc00', gold=True), S, (.32, -1.82, .95), seg=10, rings=6)
    for i, z in enumerate((.1, .3)): box(f'Step{i}', (1.6 - i * .3, .5 - i * .12, .2), mat('e5e7eb'), S, (0, -1.95 + i * .1, z * .6 + .02), bevel=.04)
    for x in (-1.45, 1.45):
        box(f'Win{x}', (.78, .1, .78), mat('c4f1ff'), S, (x, -1.72, 1.25), bevel=.04)
        box(f'WinFrame{x}', (.9, .08, .9), mat(WHITE), S, (x, -1.69, 1.25), bevel=.05)
        box(f'WinBarV{x}', (.05, .12, .78), mat(WHITE), S, (x, -1.76, 1.25), bevel=.01); box(f'WinBarH{x}', (.78, .12, .05), mat(WHITE), S, (x, -1.76, 1.25), bevel=.01)
    box('SignBoard', (2.5, .12, .75), mat(WHITE), S, (0, -1.75, 2.42), bevel=.06)
    text('SignText', 'LEARN & WIN!', .34, mat(PINK), S, (0, -1.83, 2.42))
    box('Tower', (1.0, 1.0, 1.0), mat(WHITE), S, (0, 0, 4.9), bevel=.05)
    cone('TowerRoof', .9, .9, mat(PINK), S, (0, 0, 5.85), (0, 0, R(45)), seg=4)
    bell = empty('Bell', (0, 0, 5.2), S)
    cyl('BellMesh', .12, .28, .38, mat('ffcc00', gold=True), bell, (0, 0, -.2), seg=20)
    sphere('Clapper', .06, mat(INK), bell, (0, 0, -.42), seg=8, rings=6)
    q = empty('QMark', (0, 0, 8.0), S)
    text('QText', '?', 1.5, mat(SUN), q, (0, 0, 0), extrude=.15)
    return S

# ------------------------------------------------------------------ NATURE + PROPS
def build_nature():
    out = []
    for name, col, shape in (('Tree_round', '3fbf4a', 0), ('Tree_round2', '2fa83d', 1), ('Tree_blossom', 'ff9fd0', 0), ('Tree_lemon', 'ffd23f', 1), ('Tree_lilac', 'c4b5fd', 0)):
        t = empty(name)
        tube('Trunk', [(0, 0, 0), (.05, 0, 1.2), (-.05, .03, 2.3)], .3, mat('9a6233'), t, radii=[1.2, .9, .7])
        balls = [(0, 0, 3.0, 1.45), (.85, .2, 2.65, 1.0), (-.8, -.25, 2.7, 1.05), (.1, -.7, 2.8, .95), (-.1, .75, 2.9, .95), (0, 0, 3.8, .9)] if shape == 0 else \
                [(0, 0, 2.9, 1.25), (.6, .5, 3.3, .9), (-.6, -.3, 3.4, .9), (0, 0, 4.0, .8), (.7, -.5, 2.6, .75)]
        blob('Canopy', balls, mat(col), t, res=.22)
        if col == '3fbf4a':
            for i in range(5):
                a = i * 1.3; sphere(f'Apple{i}', .14, mat(RED), t, (math.cos(a) * 1.25, math.sin(a) * 1.25, 2.6 + (i % 3) * .35), seg=10, rings=6)
        out.append(t)
    t = empty('Tree_pine')
    cyl('PineTrunk', .22, .28, 1.2, mat('9a6233'), t, (0, 0, .6), seg=10)
    for i, (r, z) in enumerate(((1.5, 1.7), (1.2, 2.6), (.85, 3.4))): cone(f'PineLayer{i}', r, 1.4, mat('2e9e5b'), t, (0, 0, z), seg=10)
    out.append(t)
    for name, col in (('Flower_pink', PINK), ('Flower_yellow', SUN), ('Flower_white', 'ffffff'), ('Flower_purple', GRAPE)):
        f = empty(name)
        tube('Stem', [(0, 0, 0), (.02, 0, .2), (0, 0, .42)], .025, mat('3fa83d'), f)
        for i in range(5):
            a = i / 5 * 2 * math.pi; sphere(f'Petal{i}', 1, mat(col), f, (math.cos(a) * .1, math.sin(a) * .1, .45), (.09, .09, .03), seg=10, rings=6)
        sphere('Center', .055, mat(SUN if col != SUN else TANG), f, (0, 0, .47), seg=10, rings=6)
        sphere('Leaf', 1, mat('3fa83d'), f, (.07, 0, .15), (.09, .035, .02), seg=8, rings=6).rotation_euler = (0, R(-30), 0)
        out.append(f)
    c = empty('Cloud'); blob('CloudPuff', [(0, 0, 0, 2.0), (1.6, 0, -.2, 1.5), (-1.7, .2, -.25, 1.5), (.6, .5, .6, 1.4), (-.6, -.4, .5, 1.3), (2.8, 0, -.5, 1.0), (-2.9, 0, -.5, 1.0)], mat(WHITE), c, res=.3)
    out.append(c)
    r = empty('Rock'); blob('RockBody', [(0, 0, 0, .7), (.4, .2, -.1, .5), (-.3, -.2, -.1, .5)], mat('a8a29e'), r, res=.12); out.append(r)
    bu = empty('Bush'); blob('BushBody', [(0, 0, .3, .7), (.5, .1, .25, .55), (-.5, -.1, .25, .55), (0, .4, .35, .5)], mat('34b84a'), bu, res=.14)
    for i in range(4): sphere(f'Berry{i}', .07, mat(PINK), bu, (math.cos(i * 1.6) * .6, math.sin(i * 1.6) * .5, .5), seg=8, rings=6)
    out.append(bu)
    bn = empty('Bench')
    for i in range(3): box(f'Slat{i}', (2.2, .22, .08), mat(TANG), bn, (0, -.25 + i * .25, .55), bevel=.03)
    for i in range(2): box(f'Back{i}', (2.2, .08, .18), mat(TANG), bn, (0, .38, .8 + i * .26), bevel=.03)
    for x in (-.9, .9):
        box(f'Leg{x}', (.12, .7, .5), mat(INK), bn, (x, 0, .27), bevel=.03); box(f'BackLeg{x}', (.1, .08, .7), mat(INK), bn, (x, .4, .75), bevel=.02)
    out.append(bn)
    bf = empty('Butterfly'); sphere('BBody', 1, mat(INK), bf, (0, 0, 0), (.03, .14, .03), seg=10, rings=6)
    for side, s in (('L', -1), ('R', 1)):
        w = empty('BWing' + side, (s * .02, 0, 0), bf)
        sphere(f'BW1{side}', 1, mat(TANG, .9), w, (s * .14, -.04, 0), (.13, .1, .01), seg=12, rings=6)
        sphere(f'BW2{side}', 1, mat(SUN, .9), w, (s * .1, .08, 0), (.08, .07, .01), seg=10, rings=6)
    out.append(bf)
    st = empty('Star'); text('StarShape', '*', 2.2, mat('ffd23f'), st, (0, 0, 0), extrude=.18); out.append(st)
    return out

def build_ground():
    G = empty('Ground')
    cyl('Grass', 120, 120, .1, mat('3fae3a'), G, (0, 0, -.05), seg=64, sharp=30)
    cyl('ParkLawn', 44, 44, .06, mat('56c447'), G, (0, 0, .0), seg=96, sharp=30)
    bm = bmesh.new()
    def ring(r0, r1, z, seg=96):
        a = [bm.verts.new((math.cos(i / seg * 2 * math.pi) * r0, math.sin(i / seg * 2 * math.pi) * r0, z)) for i in range(seg)]
        b2 = [bm.verts.new((math.cos(i / seg * 2 * math.pi) * r1, math.sin(i / seg * 2 * math.pi) * r1, z)) for i in range(seg)]
        for i in range(seg): bm.faces.new((a[i], b2[i], b2[(i + 1) % seg], a[(i + 1) % seg]))
    ring(9, 10.8, .045); obj_from_bm('PathRing', bm, mat('f2c46b'), G, smooth=False)
    bm = bmesh.new()
    for r0, r1 in ((8.85, 9.0), (10.8, 10.95)):
        seg = 96; a = [bm.verts.new((math.cos(i / seg * 2 * math.pi) * r0, math.sin(i / seg * 2 * math.pi) * r0, .06)) for i in range(seg)]
        b2 = [bm.verts.new((math.cos(i / seg * 2 * math.pi) * r1, math.sin(i / seg * 2 * math.pi) * r1, .06)) for i in range(seg)]
        for i in range(seg): bm.faces.new((a[i], b2[i], b2[(i + 1) % seg], a[(i + 1) % seg]))
    obj_from_bm('PathEdge', bm, mat('e0a84a'), G, smooth=False)
    cyl('Plaza', 5, 5, .08, mat('ffd98a'), G, (0, 0, .03), seg=64, sharp=30)
    torus('PlazaRing', 4.2, .06, mat(TANG), G, (0, 0, .07), seg=64, rseg=6)
    sp = Batch()
    for ang, rr in ((30, 13.2), (90, 13.2), (150, 13.2), (210, 13.2), (270, 13.2), (330, 20.5), (180, 33.5), (125, 33), (255, 33), (55, 33)):  # stepping-stone paths
        a = R(ang); dx, dy = math.sin(a), -math.cos(a)
        for k in range(int((rr - 10.8) / .7)):
            r = 11.2 + k * .7; sp.cyl(.32, .32, .05, mat('f2c46b'), (dx * r, dy * r, .03), 12)
    sp.done('Stepping', G)
    bm = bmesh.new()
    seg = 128; a_ = [bm.verts.new((math.cos(i / seg * 2 * math.pi) * 30.4, math.sin(i / seg * 2 * math.pi) * 30.4, .045)) for i in range(seg)]
    b_ = [bm.verts.new((math.cos(i / seg * 2 * math.pi) * 31.8, math.sin(i / seg * 2 * math.pi) * 31.8, .045)) for i in range(seg)]
    for i in range(seg): bm.faces.new((a_[i], b_[i], b_[(i + 1) % seg], a_[(i + 1) % seg]))
    obj_from_bm('OuterPath', bm, mat('f2c46b'), G, smooth=False)
    hills = Batch()
    for i in range(16):
        a = i / 16 * 2 * math.pi + .2; r = 98 + (i % 3) * 10
        hills.ball(14 + (i % 4) * 3, mat('3aa63a' if i % 2 else '48b847'), (math.cos(a) * r, math.sin(a) * r, -8), seg=20, scale=(1.4, 1.4, .7))
    hills.done('Hills', G)
    f = Batch(); cols = [PINK, SUN, SKY, GRAPE, TANG, LIME]
    for i in range(112):
        a = i / 112 * 2 * math.pi; x, y = math.sin(a) * 44, -math.cos(a) * 44
        q = Vector((0, 1, 0)).rotation_difference(Vector((x, y, 0)).normalized())
        f.cube((.36, .2, 1.1), mat(cols[i % 6]), (x, y, .55), rot=q)
        f.add(lambda bm, M: bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=.26, radius2=0, depth=.3, matrix=M), mat(cols[i % 6]),
              Matrix.Translation((x, y, 1.25)) @ q.to_matrix().to_4x4() @ Matrix.Rotation(R(45), 4, 'Z') @ Matrix.Diagonal((1, .55, 1, 1)))
    f.done('FencePosts', G)
    torus('FenceRail', 44, .07, mat(WHITE), G, (0, 0, .85), seg=160, rseg=6)
    torus('FenceRail2', 44, .07, mat(WHITE), G, (0, 0, .4), seg=160, rseg=6)
    return G

# ------------------------------------------------------------------ build + export
P = build_player(); build_cosmetics()
for k, t in (('a_tramp', 'Trampoline'), ('a_slide', 'Super Slide'), ('a_swing', 'Swings'), ('a_merry', 'Merry-Go-Round'), ('a_seesaw', 'Seesaw'), ('a_coaster', 'Roller Coaster')):
    build_sign(k, t)
build_tramp(); build_swing(); build_merry(); build_seesaw(); build_slide()
C, K, pts = build_coaster(); build_school(); build_nature()
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_more; build_more.install(globals())
import build_world; build_world.install(globals(), LAYOUT)

# the badge glyph is not in Blender's built-in font; swap for a 5-point star mesh
b = bpy.data.objects.get('Badge')
if b:
    par = b.parent; loc = b.location.copy(); bpy.data.objects.remove(b)
    bm = bmesh.new(); outer, inner = .09, .04; vs = []
    for i in range(10):
        r = outer if i % 2 == 0 else inner; a = math.pi / 2 + i * math.pi / 5; vs.append(bm.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
    f = bm.faces.new(vs); bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, .02, 0), verts=[v for v in bm.verts if v not in vs])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    obj_from_bm('Badge', bm, mat(SUN), par, (0, -.205, .14), smooth=False)
for nm in ('CapeStar', 'StarShape'):          # '*' in Bfont is small; replace with proper stars too
    o = bpy.data.objects.get(nm)
    if not o: continue
    par = o.parent; loc = o.location.copy(); big = 1.0 if nm == 'StarShape' else .16; bpy.data.objects.remove(o)
    bm = bmesh.new(); vs = []
    for i in range(10):
        r = big if i % 2 == 0 else big * .45; a = math.pi / 2 + i * math.pi / 5; vs.append(bm.verts.new((math.cos(a) * r, 0, math.sin(a) * r)))
    f = bm.faces.new(vs); ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, big * .25, 0), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    obj_from_bm(nm, bm, mat(SUN), par, loc, smooth=False)

os.makedirs(os.path.join(ROOT, 'assets', 'models'), exist_ok=True)
out = os.path.join(ROOT, 'assets', 'models', 'smartypark.glb')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True, export_yup=True, export_cameras=False,
                          export_lights=False, export_extras=False, export_texcoords=False, export_normals=True)
# Convert the GLB into plain glTF JSON with the binary buffer embedded as base64,
# so any static host (GitHub Pages, artifact hosting) serves it as ordinary JSON.
import struct, base64
with open(out, 'rb') as fh: glb = fh.read()
jlen = struct.unpack_from('<I', glb, 12)[0]; gj = json.loads(glb[20:20 + jlen])
blen = struct.unpack_from('<I', glb, 20 + jlen)[0]; binc = glb[28 + jlen: 28 + jlen + blen]
gj['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(binc).decode()
final = os.path.join(ROOT, 'assets', 'models', 'smartypark.gltf.json')
with open(final, 'w') as fh: json.dump(gj, fh, separators=(',', ':'))
os.remove(out); out = final
json.dump({'points': [[round(v, 3) for v in p] for p in pts[::4]]}, open(os.path.join(ROOT, 'data', 'coaster.json'), 'w'))
tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
print('exported', out, os.path.getsize(out) // 1024, 'KB', 'objects', len(bpy.data.objects), 'faces', tris)
