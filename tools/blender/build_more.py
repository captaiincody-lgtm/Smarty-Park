"""Extra models for Smarty Park, imported by build_models.py before export:
new rides (Ferris wheel, Super Flyer, teacups, zip line, dino spring rider, monkey bars),
16 more outfits, and the trophy cup + trophy shelf. Uses the helpers defined in build_models.py."""
import math, bmesh
from mathutils import Vector, Euler, Matrix

def install(H):
    g = H  # helpers namespace (dict from build_models)
    empty, mat, sphere, capsule, cyl, box, cone, torus, tube, text, blob, Batch, rod, obj_from_bm, cap_shell, build_sign = (
        g['empty'], g['mat'], g['sphere'], g['capsule'], g['cyl'], g['box'], g['cone'], g['torus'], g['tube'], g['text'],
        g['blob'], g['Batch'], g['rod'], g['obj_from_bm'], g['cap_shell'], g['build_sign'])
    R = math.radians
    PINK, SUN, SKY, GRAPE, TANG, LIME, INK, WHITE, RED = 'ff5fa2', 'ffd23f', '4cc3ff', '8b5cf6', 'ff8a3d', '5fd35a', '2b2350', 'ffffff', 'ef4444'
    BLACK = '1f1a3a'

    def star(name, r, depth, m, parent, loc=(0, 0, 0), rot=(0, 0, 0), inner=.45):
        bm = bmesh.new(); vs = []
        for i in range(10):
            rr = r if i % 2 == 0 else r * inner; a = math.pi / 2 + i * math.pi / 5
            vs.append(bm.verts.new((math.cos(a) * rr, 0, math.sin(a) * rr)))
        f = bm.faces.new(vs); ext = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return obj_from_bm(name, bm, m, parent, loc, rot, smooth=False)

    def heart(name, s, depth, m, parent, loc):
        bm = bmesh.new(); vs = []
        for i in range(28):
            t = i / 28 * 2 * math.pi
            x = 16 * math.sin(t) ** 3; z = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
            vs.append(bm.verts.new((x * s / 16, 0, z * s / 16)))
        f = bm.faces.new(vs); ext = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return obj_from_bm(name, bm, m, parent, loc, smooth=False)

    # ================================================================ OUTFITS
    # hats (origin = HatAnchor, 0.27 above head centre; head radius there ~0.34)
    h = empty('Hat_wizard'); pm = mat('5b21b6')
    cyl('WizBrim', .62, .62, .04, pm, h, (0, 0, .02), seg=36)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=28, radius1=.36, radius2=0, depth=1.05)
    for v in bm.verts:
        k = (v.co.z + .525) / 1.05; v.co.x += .22 * k ** 2.2          # floppy bent tip
    obj_from_bm('WizCone', bm, pm, h, (0, 0, .55))
    cyl('WizBand', .37, .36, .08, mat(SUN), h, (0, 0, .08), seg=28)
    for i, (x, z) in enumerate(((-.12, .35), (.1, .55), (-.02, .75))): star(f'WizStar{i}', .07, .02, mat(SUN), h, (x, -.31 + z * .12, z))
    h = empty('Hat_pirate'); bk = mat('222222')
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=.62, radius2=.62, depth=.05)
    for v in bm.verts:
        a = math.atan2(v.co.y, v.co.x); r = math.hypot(v.co.x, v.co.y); v.co.z += .28 * (r / .62) ** 2 * (.5 + .5 * math.cos(3 * (a + math.pi / 2)))
    obj_from_bm('PirateBrim', bm, bk, h, (0, 0, .02))
    cyl('PirateCrown', .37, .33, .3, bk, h, (0, 0, .18), seg=28, bevel=.05)
    sphere('Skull', .07, mat(WHITE), h, (0, -.36, .2), (1, .6, 1), seg=12, rings=8)
    for s in (-1, 1): rod(f'Bone{s}', (-.1, -.37, .1 + .1 * (s > 0)), (.1, -.37, .1 + .1 * (s < 0)), .015, mat(WHITE), h)
    torus('PirateTrim', .37, .02, mat(SUN), h, (0, 0, .05), seg=28, rseg=6)
    h = empty('Hat_bunny'); wh = mat('fafafa'); pk = mat('ffb6d1')
    torus('BunnyBand', .34, .03, mat(PINK), h, (0, 0, -.12), (R(90), 0, 0), seg=28, rseg=8, arc=math.pi)
    for side, s in (('L', -1), ('R', 1)):
        e = empty('Ear' + side, (s * .14, 0, .13), h); e.rotation_euler = (0, R(s * 12), 0)
        sphere(f'EarOut{side}', 1, wh, e, (0, 0, .32), (.1, .06, .34), seg=16, rings=10)
        sphere(f'EarIn{side}', 1, pk, e, (0, -.035, .32), (.06, .04, .27), seg=12, rings=8)
    h = empty('Hat_astro')
    sphere('AstroBubble', .6, mat('c4f1ff', .28), h, (0, 0, -.27), seg=32, rings=20)
    torus('AstroCollar', .3, .07, mat('e5e7eb'), h, (0, 0, -.8), seg=32, rseg=10)
    cyl('AstroAntenna', .015, .015, .25, mat('9ca3af'), h, (.2, 0, .38))
    sphere('AstroTip', .045, mat(RED), h, (.2, 0, .52), seg=10, rings=6)
    h = empty('Hat_flower')
    torus('FlowerRing', .36, .035, mat('3fa83d'), h, (0, 0, .0), seg=32, rseg=8)
    for i in range(8):
        a = i / 8 * 2 * math.pi; c = ('ff5fa2', 'ffd23f', 'ffffff', 'c4b5fd')[i % 4]; x, y = math.cos(a) * .37, math.sin(a) * .37
        for k in range(5):
            b = k / 5 * 2 * math.pi; sphere(f'FP{i}{k}', 1, mat(c), h, (x + math.cos(b) * .05, y + math.sin(b) * .05, .04), (.045, .045, .02), seg=8, rings=6)
        sphere(f'FC{i}', .025, mat(TANG), h, (x, y, .06), seg=8, rings=6)
    # faces (origin = head centre; eyes at x ±0.15, z 0.06, front y ≈ -0.36)
    h = empty('Face_stars')
    for s in (-1, 1):
        star(f'StarFrame{s}', .13, .025, mat(SUN), h, (s * .15, -.43, .065))
        star(f'StarLens{s}', .09, .02, mat('ff5fa2', .75), h, (s * .15, -.445, .065))
        tube(f'StarTemple{s}', [(s * .27, -.39, .08), (s * .38, -.26, .08), (s * .42, -.05, .06)], .013, mat(SUN), h)
    h = empty('Face_patch')
    sphere('Patch', 1, mat('111111'), h, (.15, -.385, .07), (.11, .03, .1), seg=16, rings=8)
    tube('PatchStrap', [(.06, -.38, .16), (-.12, -.37, .25), (-.3, -.25, .3), (-.4, -.05, .28)], .014, mat('111111'), h)
    h = empty('Face_hearts')
    for s in (-1, 1):
        heart(f'HeartFrame{s}', .13, .025, mat('e11d48'), h, (s * .15, -.43, .06))
        heart(f'HeartLens{s}', .095, .02, mat('ff9fb8', .7), h, (s * .15, -.445, .065))
        tube(f'HeartTemple{s}', [(s * .27, -.39, .08), (s * .38, -.26, .08), (s * .42, -.05, .06)], .013, mat('e11d48'), h)
    # backs (origin = BackAnchor on the torso's back, +y is behind the body)
    h = empty('Back_jet'); sv = mat('d1d5db', gold=True)
    for s in (-1, 1):
        cyl(f'JetTank{s}', .13, .13, .55, sv, h, (s * .15, .16, -.3), seg=20)
        cone(f'JetCap{s}', .13, .18, mat(RED), h, (s * .15, .16, .06), seg=20)
        cyl(f'JetNozzle{s}', .07, .1, .1, mat('6b7280'), h, (s * .15, .16, -.62), seg=16)
        fl = empty(f'JetFlame{s}', (s * .15, .16, -.68), h)
        cone(f'JetFire{s}', .09, .35, mat('ff8a3d', .85), fl, (0, 0, -.17), (R(180), 0, 0), seg=12)
        cone(f'JetCore{s}', .05, .22, mat('ffe066', .95), fl, (0, 0, -.1), (R(180), 0, 0), seg=10)
    box('JetStrap', (.4, .08, .1), mat(INK), h, (0, .05, -.25), bevel=.03)
    h = empty('Back_dragon'); dg = mat('22a06b'); dk = mat('116149')
    for side, s in (('L', -1), ('R', 1)):
        w = empty('Wing' + side, (s * .08, .06, -.05), h)
        bm = bmesh.new()
        pts = [(0, 0, 0), (s * .25, .05, .3), (s * .55, .05, .42), (s * .8, .07, .32), (s * .7, .06, .1), (s * .75, .07, -.12), (s * .5, .05, -.05), (s * .45, .05, -.28), (s * .22, .04, -.15)]
        vs = [bm.verts.new(p) for p in pts]; bm.faces.new(vs if s > 0 else vs[::-1])
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.02)
        obj_from_bm(f'Membrane{side}', bm, dg, w, smooth=False)
        for p in (pts[2], pts[3], pts[5], pts[7]): rod(f'Rib{side}{p[0]:.2f}', (0, .03, 0), (p[0], p[1] - .005, p[2]), .02, dk, w)
    h = empty('Back_shell')
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=14, radius=1)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -.05], context='VERTS')
    bmesh.ops.scale(bm, vec=Vector((.36, .26, .46)), verts=bm.verts)
    obj_from_bm('ShellDome', bm, mat('3f8f3a'), h, (0, .02, -.3))
    for i, (x, z) in enumerate(((0, -.3), (-.17, -.12), (.17, -.12), (-.17, -.48), (.17, -.48), (0, -.02), (0, -.58))):
        cyl(f'Plate{i}', .1, .1, .04, mat('9ccc65'), h, (x, .25 - abs(x) * .35 - abs(z + .3) * .3, z), (R(90), 0, 0), seg=6)
    h = empty('Back_balloons'); bb = empty('Balloons', (0, .1, 0), h)
    for i, (x, z, c) in enumerate(((-.3, 1.25, PINK), (0, 1.45, SKY), (.32, 1.2, SUN))):
        sphere(f'Balloon{i}', 1, mat(c), bb, (x, .15, z), (.22, .22, .27), seg=18, rings=12)
        cone(f'Knot{i}', .04, .06, mat(c), bb, (x, .15, z - .29), (R(180), 0, 0), seg=8)
        tube(f'String{i}', [(0, 0, 0), (x * .4, .08, z * .4), (x, .15, z - .32)], .006, mat('6b7280'), bb)

    # ================================================================ TROPHIES
    t = empty('Trophy'); metal = mat('cccccc', name='TrophyMetal'); plaque = mat('8b5cf6', name='TrophyPlaque')
    box('TrophyBase', (.42, .42, .14), mat('5b3a1e'), t, (0, 0, .07), bevel=.03)
    box('TrophyPlate', (.3, .02, .08), plaque, t, (0, -.215, .07), bevel=.008)
    cyl('TrophyFoot', .12, .16, .06, metal, t, (0, 0, .17), seg=20)
    cyl('TrophyStem', .04, .05, .2, metal, t, (0, 0, .3), seg=14)
    cyl('TrophyCup', .3, .1, .4, metal, t, (0, 0, .6), seg=28)
    torus('TrophyRim', .3, .025, metal, t, (0, 0, .8), seg=28, rseg=6)
    for s in (-1, 1): torus(f'TrophyHandle{s}', .1, .025, metal, t, (s * .32, 0, .62), (R(90), 0, 0), seg=16, rseg=6)
    star('TrophyStar', .09, .02, plaque, t, (0, -.24, .6))
    S = empty('TrophyShelf'); wd = mat('b8742f'); dw = mat('8a5322')
    box('ShelfBack', (4.6, .12, 3.6), dw, S, (0, .45, 1.8), bevel=.03)
    for x in (-2.3, 2.3): box(f'ShelfSide{x}', (.14, 1.0, 3.6), wd, S, (x, 0, 1.8), bevel=.04)
    for i, z in enumerate((.07, 1.17, 2.27, 3.42)): box(f'ShelfBoard{i}', (4.74, 1.04, .14), wd, S, (0, 0, z), bevel=.04)
    box('ShelfCrest', (3.0, .14, .7), mat(GRAPE), S, (0, .05, 3.95), bevel=.08)
    text('ShelfTitle', 'TROPHIES', .42, mat(SUN), S, (0, -.05, 3.95))
    for x in (-1.75, 1.75): star(f'ShelfStar{x}', .28, .06, mat(SUN), S, (x, 0, 4.05))
    for k in range(12):
        empty(f'Slot{k}', (-1.65 + (k % 4) * 1.1, -.05, (.14, 1.24, 2.34)[k // 4]), S)

    # ================================================================ RIDES
    # Ferris wheel (faces -y = towards the park centre)
    F = empty('Ride_ferris'); AX, RAD = 7.8, 4.8
    box('FerrisDeck', (6.6, 3.2, .26), mat(PINK), F, (0, 0, .13), bevel=.06)
    box('FerrisStep', (1.8, .45, .12), mat(SUN), F, (0, -1.8, .06), bevel=.03)
    b = Batch()
    for y in (-1.15, 1.15):
        b.rod((-2.9, y, .2), (0, y, AX), .17, mat(GRAPE), 12); b.rod((2.9, y, .2), (0, y, AX), .17, mat(GRAPE), 12)
        b.rod((-1.45, y, AX / 2), (1.45, y, AX / 2), .1, mat(GRAPE), 10)
    b.rod((0, -1.3, AX), (0, 1.3, AX), .22, mat('9ca3af'), 16)
    b.done('FerrisFrame', F)
    W = empty('FerrisWheel', (0, 0, AX), F)
    for y in (-.8, .8): torus(f'FerrisRim{y}', RAD, .1, mat(SKY), W, (0, y, 0), (R(90), 0, 0), seg=64, rseg=8)
    sp = Batch()
    for i in range(16):
        a = i / 16 * 2 * math.pi; c, s2 = math.cos(a), math.sin(a)
        for y in (-.8, .8): sp.rod((0, y, 0), (c * RAD, y, s2 * RAD), .045, mat(WHITE), 6)
    for i in range(32):
        a = i / 32 * 2 * math.pi
        for y in (-.9, .9): sp.ball(.09, mat(('ffd23f', 'ff5fa2', '4cc3ff', '5fd35a')[i % 4]), (math.cos(a) * RAD, y, math.sin(a) * RAD), seg=8)
    sp.done('FerrisSpokes', W)
    cyl('FerrisHub', .55, .55, 1.9, mat(SUN), W, (0, 0, 0), (R(90), 0, 0), seg=24, bevel=.08)
    star('FerrisHubStar', .4, .05, mat(PINK), W, (0, -.98, 0))
    cols = [PINK, SUN, SKY, LIME, TANG, GRAPE, 'f472b6', '2dd4bf']
    for i in range(8):
        a = R(-90 + i * 45); car = empty(f'FerrisCar{i}', (math.cos(a) * RAD, 0, math.sin(a) * RAD), W)
        rod(f'CarBar{i}', (0, -.8, 0), (0, .8, 0), .06, mat('9ca3af'), car)
        rod(f'CarHang{i}', (0, 0, 0), (0, 0, -.45), .05, mat('9ca3af'), car)
        cone(f'CarRoof{i}', .9, .35, mat(cols[i]), car, (0, 0, -.55), seg=8)
        for px in (-.55, .55):
            for py in (-.4, .4): rod(f'CarPost{i}{px}{py}', (px, py, -.65), (px, py, -1.75), .035, mat(WHITE), car)
        box(f'CarTub{i}', (1.3, 1.0, .6), mat(cols[i]), car, (0, 0, -2.05), bevel=.15)
        box(f'CarSeatPad{i}', (1.1, .4, .1), mat(WHITE), car, (0, .2, -1.82), bevel=.04)
        empty(f'FerrisSeat{i}', (0, 0, -1.78), car)
    # Super Flyer: spin around in a superhero pose
    Fy = empty('Ride_flyer')
    cyl('FlyerBase', 1.5, 1.7, .3, mat('6b7280'), Fy, (0, 0, .15), seg=28, bevel=.05)
    cyl('FlyerTower', .32, .4, 5.4, mat(SKY), Fy, (0, 0, 2.9), seg=20)
    for z in (1.2, 2.4, 3.6, 4.8): torus(f'FlyerBand{z}', .37, .05, mat(SUN), Fy, (0, 0, z), seg=20, rseg=6)
    rot = empty('FlyerRot', (0, 0, 5.6), Fy)
    cone('FlyerCanopy', 3.5, 1.1, mat(RED), rot, (0, 0, .75), seg=12)
    for i in range(12):
        a = i / 12 * 2 * math.pi; sphere(f'FlyerScallop{i}', .3, mat(SUN if i % 2 else WHITE), rot, (math.cos(a) * 3.4, math.sin(a) * 3.4, .2), (1, 1, .6), seg=10, rings=6)
    cyl('FlyerHubTop', .7, .7, .35, mat(SUN), rot, (0, 0, 0), seg=20)
    star('FlyerLogo', .6, .08, mat(SUN), rot, (0, -.75, 1.3))
    hcols = [RED, SKY, GRAPE, LIME]
    for i in range(4):
        arm = empty(f'FlyerArm{i}', (0, 0, 0), rot); arm.rotation_euler = (0, 0, R(i * 90))
        rod(f'FlyerBeam{i}', (0, 0, 0), (3.0, 0, 0), .08, mat(WHITE), arm)
        hg = empty(f'FlyerHang{i}', (3.0, 0, 0), arm)
        for y in (-.55, .55): rod(f'FlyerCable{i}{y}', (0, y * .3, 0), (0, y, -2.55), .025, mat('9ca3af'), hg)
        box(f'FlyerBoard{i}', (.55, 1.7, .14), mat(hcols[i]), hg, (0, 0, -2.65), bevel=.06)
        box(f'FlyerPad{i}', (.45, 1.2, .08), mat(SUN), hg, (0, .1, -2.56), bevel=.03)
        empty(f'FlyerSeat{i}', (0, 0, -2.55), hg)
    # Spinning teacups around a big teapot
    C = empty('Ride_cups')
    cyl('CupsRing', 3.4, 3.5, .3, mat('6b7280'), C, (0, 0, .15), seg=40, bevel=.05)
    base = empty('CupsBase', (0, 0, .32), C)
    cols = [PINK, SKY, SUN, LIME, GRAPE, TANG]
    for i, c in enumerate(cols):
        bm = bmesh.new(); seg = 8; a0 = i * math.pi / 3; vb, vt = [bm.verts.new((0, 0, -.05))], [bm.verts.new((0, 0, .05))]
        for k in range(seg + 1):
            a = a0 + k / seg * math.pi / 3; vb.append(bm.verts.new((math.cos(a) * 3.2, math.sin(a) * 3.2, -.05))); vt.append(bm.verts.new((math.cos(a) * 3.2, math.sin(a) * 3.2, .05)))
        for k in range(1, seg + 1):
            bm.faces.new((vt[0], vt[k], vt[k + 1])); bm.faces.new((vb[0], vb[k + 1], vb[k])); bm.faces.new((vb[k], vb[k + 1], vt[k + 1], vt[k]))
        obj_from_bm(f'CupsWedge{i}', bm, mat(c), base, sharp=40)
    blob('TeapotBody', [(0, 0, .7, .75), (0, 0, .9, .6)], mat(WHITE), base, res=.07)
    sphere('TeapotLid', .3, mat(PINK), base, (0, 0, 1.45), (1, 1, .55), seg=16, rings=8)
    sphere('TeapotKnob', .1, mat(SUN), base, (0, 0, 1.62), seg=10, rings=6)
    tube('TeapotSpout', [(.55, 0, .7), (.85, 0, .9), (1.0, 0, 1.25)], .1, mat(WHITE), base, radii=[1.3, 1, .8])
    torus('TeapotHandle', .3, .06, mat(WHITE), base, (-.7, 0, .85), (R(90), 0, 0), seg=20, rseg=8, arc=math.pi * 1.2)
    ccols = [('ff5fa2', 'ffffff'), ('4cc3ff', 'ffd23f'), ('8b5cf6', 'ffffff')]
    for i in range(3):
        a = R(i * 120 + 90); cup = empty(f'Cup{i}', (math.cos(a) * 2.0, math.sin(a) * 2.0, .05), base)
        cyl(f'Saucer{i}', 1.05, .95, .08, mat(ccols[i][1]), cup, (0, 0, .04), seg=32)
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=False, segments=32, radius1=.68, radius2=.92, depth=.85)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -.9], context='FACES')
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=-.06)
        obj_from_bm(f'CupBowl{i}', bm, mat(ccols[i][0]), cup, (0, 0, .52))
        cyl(f'CupFloor{i}', .68, .68, .06, mat(ccols[i][0]), cup, (0, 0, .12), seg=32)
        torus(f'CupRim{i}', .9, .045, mat(ccols[i][1]), cup, (0, 0, .95), seg=32, rseg=6)
        torus(f'CupHandle{i}', .22, .06, mat(ccols[i][0]), cup, (.95, 0, .55), (R(90), 0, 0), seg=16, rseg=8, arc=math.pi * 1.3)
        for k in range(8):
            b2 = k / 8 * 2 * math.pi; sphere(f'Dot{i}{k}', 1, mat(ccols[i][1]), cup, (math.cos(b2) * .83, math.sin(b2) * .83, .55 + (k % 2) * .15), (.07, .07, .07), seg=8, rings=6)
        cyl(f'CupBench{i}', .4, .4, .3, mat(WHITE), cup, (0, .25, .28), seg=20)
        empty(f'CupSeat{i}', (0, .1, .43), cup)
    # Zip line: high tower at x=-7, low tower at x=+7 (game rotates it along the outer path)
    Z = empty('Ride_zip')
    for x0, top, col, mast in ((-7, 4.85, GRAPE, 8.4), (7, .8, TANG, 4.45)):
        b = Batch()
        for dx in (-.55, .55):
            for dy in (-.55, .55): b.rod((x0 + dx, dy, 0), (x0 + dx, dy, top + 1.6), .09, mat(col), 10)
        b.done(f'ZipPosts{x0}', Z)
        box(f'ZipDeck{x0}', (1.4, 1.4, .16), mat(SUN), Z, (x0, 0, top), bevel=.05)
        cone(f'ZipRoof{x0}', 1.15, .7, mat(PINK), Z, (x0, 0, top + 1.95), (0, 0, R(45)), seg=4)
        rod(f'ZipMast{x0}', (x0, 0, top + 2.2), (x0, 0, mast), .07, mat('6b7280'), Z)
        rl = Batch()
        for (ax, ay), (bx, by) in ((((-.6, .6), (.6, .6))), (((-.6, -.6), (.6, -.6)))):
            rl.rod((x0 + ax, ay, top + .8), (x0 + bx, by, top + .8), .04, mat(WHITE), 6)
        rl.done(f'ZipRail{x0}', Z)
    ld = Batch()
    for y in (-.4, .4): ld.rod((-7.75, y, 0), (-7.75, y, 4.85), .06, mat(TANG), 8)
    for i in range(1, 10): ld.rod((-7.75, -.4, i * .5), (-7.75, .4, i * .5), .045, mat(TANG), 8)
    ld.done('ZipLadder', Z)
    rod('ZipCable', (-7, 0, 8.25), (7, 0, 4.3), .035, mat('374151'), Z, seg=8)
    tr = empty('ZipTrolley', (-6.5, 0, 8.25 + .5 * (4.3 - 8.25) / 14), Z)
    cyl('TrolleyWheel', .14, .14, .1, mat(RED), tr, (0, 0, .05), (R(90), 0, 0), seg=16)
    box('TrolleyBody', (.35, .12, .2), mat(SUN), tr, (0, 0, -.06), bevel=.04)
    rod('TrolleyRod', (0, 0, -.1), (0, 0, -.6), .03, mat('9ca3af'), tr)
    tube('TrolleyGrip', [(0, -.32, -.6), (0, 0, -.62), (0, .32, -.6)], .045, mat(RED), tr)
    # Dino spring rider
    D = empty('Ride_spring')
    cyl('SpringBase', .75, .85, .14, mat('6b7280'), D, (0, 0, .07), seg=24, bevel=.03)
    tube('SpringCoil', [(math.cos(i * .35) * .22, math.sin(i * .35) * .22, .14 + i * .03) for i in range(25)], .045, mat('d1d5db'), D, smooth_curve=True, caps=True)
    db = empty('SpringBody', (0, 0, .86), D); gr = mat('4ade80')
    blob('DinoBody', [(0, 0, .25, .55), (0, .45, .2, .4), (0, .85, .15, .25), (0, -.45, .55, .3), (0, -.6, .85, .3)], gr, db, res=.06)
    sphere('DinoHead', .3, gr, db, (0, -.72, 1.05), (1, 1.2, .9), seg=18, rings=12)
    for s in (-1, 1):
        sphere(f'DinoEye{s}', .07, mat(WHITE), db, (s * .14, -.95, 1.15), seg=10, rings=6)
        sphere(f'DinoPupil{s}', .035, mat(BLACK), db, (s * .15, -1.0, 1.16), seg=8, rings=6)
        sphere(f'DinoLeg{s}', 1, gr, db, (s * .3, -.1, -.05), (.14, .2, .14), seg=12, rings=8)
        sphere(f'DinoHandle{s}', .07, mat(RED), db, (s * .2, -.48, .8), seg=10, rings=6)
    tube('DinoSmile', [(-.15, -.98, .95), (0, -1.04, .9), (.15, -.98, .95)], .02, mat(BLACK), db)
    for i, (y, z) in enumerate(((-.25, .72), (.1, .62), (.45, .55), (.75, .4))): cone(f'DinoSpike{i}', .1, .22, mat(TANG), db, (0, y, z + .1), seg=6)
    box('DinoSaddle', (.5, .5, .1), mat(RED), db, (0, -.05, .66), bevel=.04)
    empty('SpringSeat', (0, -.05, .72), db)
    # Monkey bars (game rotates it along the outer path)
    M = empty('Ride_bars'); bm2 = Batch(); L = 3.3
    for x in (-L, L):
        for y in (-.55, .55): bm2.rod((x, y, 0), (x, y, 3.0), .08, mat(SKY), 10)
        for i in range(1, 6): bm2.rod((x, -.55, i * .5), (x, .55, i * .5), .045, mat(SUN), 8)
    for y in (-.55, .55): bm2.rod((-L, y, 3.0), (L, y, 3.0), .07, mat(SKY), 10)
    for i in range(13): x = -L + .275 + i * .55; bm2.rod((x, -.55, 3.0), (x, .55, 3.0), .04, mat(('ff5fa2', 'ffd23f', '5fd35a')[i % 3]), 8)
    for x in (-L, L):
        for y in (-.55, .55): bm2.ball(.12, mat(SUN), (x, y, 3.05), 10)
    bm2.done('BarsFrame', M)
    for k, t in (('a_ferris', 'Ferris Wheel'), ('a_flyer', 'Super Flyer'), ('a_cups', 'Spinning Teacups'), ('a_zip', 'Zip Line'), ('a_spring', 'Dino Bouncer'), ('a_bars', 'Monkey Bars')):
        build_sign(k, t)
