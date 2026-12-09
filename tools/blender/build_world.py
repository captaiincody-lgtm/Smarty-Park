"""Theme-park world for Smarty Park, built from data/layout.json:
ground + paths + plazas + pond + fence, and the props that make it feel like a park
(food & drink stands with all their snacks, lamps, benches' friends, picnic tables, fountain,
zone arches, entrance gate, ticket booths, flower beds, lily pads, park map board)."""
import math, json, os, bmesh
from mathutils import Vector, Matrix

def load_layout(root):
    return json.load(open(os.path.join(root, 'data', 'layout.json')))

def install(H, L):
    empty, mat, sphere, capsule, cyl, box, cone, torus, tube, text, blob, Batch, rod, obj_from_bm = (
        H['empty'], H['mat'], H['sphere'], H['capsule'], H['cyl'], H['box'], H['cone'], H['torus'], H['tube'], H['text'],
        H['blob'], H['Batch'], H['rod'], H['obj_from_bm'])
    R = math.radians
    PINK, SUN, SKY, GRAPE, TANG, LIME, INK, WHITE, RED = 'ff5fa2', 'ffd23f', '4cc3ff', '8b5cf6', 'ff8a3d', '5fd35a', '2b2350', 'ffffff', 'ef4444'
    B = lambda x, z, y=0: (x, -z, y)            # three.js (x, z, height) -> Blender (x, y, z)

    def star(name, r, depth, m, parent, loc=(0, 0, 0), rot=(0, 0, 0)):
        bm = bmesh.new(); vs = []
        for i in range(10):
            rr = r if i % 2 == 0 else r * .45; a = math.pi / 2 + i * math.pi / 5
            vs.append(bm.verts.new((math.cos(a) * rr, 0, math.sin(a) * rr)))
        f = bm.faces.new(vs); ext = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0, depth, 0), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return obj_from_bm(name, bm, m, parent, loc, rot, smooth=False)

    # ================================================================ GROUND
    G = empty('Ground'); RP = L['radius']
    cyl('Grass', 230, 230, .1, mat('3fae3a'), G, (0, 0, -.05), seg=96, sharp=30)
    cyl('ParkLawn', RP, RP, .06, mat('56c447'), G, (0, 0, 0), seg=180, sharp=30)
    def disc(bm, c, r, z, seg=40):
        vs = [bm.verts.new((c[0] + math.cos(i / seg * 2 * math.pi) * r, c[1] + math.sin(i / seg * 2 * math.pi) * r, z)) for i in range(seg)]
        bm.faces.new(vs)
    def ribbon(bm, a, b, w, z):
        a, b = Vector((a[0], a[1], 0)), Vector((b[0], b[1], 0)); d = (b - a).normalized(); n = Vector((-d.y, d.x, 0)) * (w / 2)
        bm.faces.new([bm.verts.new((p.x, p.y, z)) for p in (a - n, b - n, b + n, a + n)])
    for nm, extra, z, col in (('PathEdge', .7, .035, 'e0a84a'), ('Paths', 0, .05, 'f2c46b')):
        bm = bmesh.new()
        for p in L['paths']:
            pts = [(x, -zz) for x, zz in p['pts']]; w = p['w'] + extra
            for i in range(len(pts) - 1): ribbon(bm, pts[i], pts[i + 1], w, z)
            for q in pts: disc(bm, q, w / 2, z)
        obj_from_bm(nm, bm, mat(col), G, smooth=False)
    for pl in L['plazas'] + L['pads']:
        cyl('Plaza_' + pl['id'], pl['r'], pl['r'], .08, mat(pl['color']), G, B(pl['x'], pl['z'], .04), seg=72, sharp=30)
        torus('PlazaEdge_' + pl['id'], pl['r'], .14, mat(pl['edge']), G, B(pl['x'], pl['z'], .08), seg=72, rseg=6)
    for rg in L['rings']:
        bm = bmesh.new(); seg = 72; c = (rg['x'], -rg['z'])
        a = [bm.verts.new((c[0] + math.cos(i / seg * 2 * math.pi) * rg['r0'], c[1] + math.sin(i / seg * 2 * math.pi) * rg['r0'], .05)) for i in range(seg)]
        b = [bm.verts.new((c[0] + math.cos(i / seg * 2 * math.pi) * rg['r1'], c[1] + math.sin(i / seg * 2 * math.pi) * rg['r1'], .05)) for i in range(seg)]
        for i in range(seg): bm.faces.new((a[i], b[i], b[(i + 1) % seg], a[(i + 1) % seg]))
        obj_from_bm('Ring_' + rg['id'], bm, mat(rg['color']), G, smooth=False)
    pd = L['pond']
    for nm, grow, z, col in (('PondShore', 2.0, .03, 'f2d08a'), ('PondDeep', 0, .055, '38bdf8'), ('PondShallow', -1.6, .065, '7dd3fc')):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=1, radius2=1, depth=.02)
        bmesh.ops.scale(bm, vec=Vector((pd['rx'] + grow, pd['rz'] + grow, 1)), verts=bm.verts)
        obj_from_bm(nm, bm, mat(col), G, B(pd['x'], pd['z'], z), smooth=False)
    # perimeter fence with an opening at the main gate
    f = Batch(); cols = [PINK, SUN, SKY, GRAPE, TANG, LIME]; n = int(2 * math.pi * RP / 2.4); prev = None
    for i in range(n + 1):
        a = i / n * 2 * math.pi; x, zz = math.sin(a) * RP, math.cos(a) * RP
        gate = abs(x) < 6.8 and zz > 0
        if not gate and i < n:
            q = Vector((0, 1, 0)).rotation_difference(Vector((x, -zz, 0)).normalized())
            f.cube((.36, .2, 1.1), mat(cols[i % 6]), (x, -zz, .55), rot=q)
            f.add(lambda bm, M: bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=.26, radius2=0, depth=.3, matrix=M), mat(cols[i % 6]),
                  Matrix.Translation((x, -zz, 1.25)) @ q.to_matrix().to_4x4() @ Matrix.Rotation(R(45), 4, 'Z') @ Matrix.Diagonal((1, .55, 1, 1)))
        if prev and not gate and not prev[2]:
            for h in (.4, .85): f.rod((prev[0], -prev[1], h), (x, -zz, h), .06, mat(WHITE), 6)
        prev = (x, zz, gate)
    f.done('Fence', G)
    hills = Batch()
    for i in range(18):
        a = i / 18 * 2 * math.pi + .2; r = 150 + (i % 3) * 12
        hills.ball(18 + (i % 4) * 4, mat('3aa63a' if i % 2 else '48b847'), (math.cos(a) * r, math.sin(a) * r, -9), seg=20, scale=(1.5, 1.5, .7))
    hills.done('Hills', G)

    # ================================================================ FOOD + DRINKS (origin = where the hand holds it)
    def pizza(p, s):
        bm = bmesh.new(); v = [bm.verts.new(c) for c in ((-.2 * s, 0, 0), (.2 * s, 0, 0), (0, 0, .48 * s))]
        f = bm.faces.new(v); ext = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0, .045 * s, 0), verts=[e for e in ext['geom'] if isinstance(e, bmesh.types.BMVert)])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); obj_from_bm('Cheese', bm, mat('ffcf4d'), p, smooth=False)
        tube('Crust', [(-.23 * s, .02 * s, 0), (0, .03 * s, -.02 * s), (.23 * s, .02 * s, 0)], .05 * s, mat('e0a050'), p)
        for i, (x, z) in enumerate(((-.06, .1), (.07, .14), (0, .27))):
            cyl(f'Pep{i}', .05 * s, .05 * s, .012 * s, mat('d9342b'), p, (x * s, -.006 * s, z * s), (R(90), 0, 0), seg=14)
        for i, (x, z) in enumerate(((-.12, .12), (.1, .2))): sphere(f'Drip{i}', .025 * s, mat('ffcf4d'), p, (x * s, .0, (z - .03) * s), (1, 1, 1.6), seg=8, rings=6)
    def icecream(p, s):
        cone('Cone', .11 * s, .32 * s, mat('e8b46a'), p, (0, 0, .16 * s), (R(180), 0, 0), seg=16)
        for i in range(3): torus(f'Waffle{i}', (.03 + i * .03) * s, .006 * s, mat('c98a3c'), p, (0, 0, (.08 + i * .08) * s), seg=16, rseg=4)
        sphere('Scoop1', .12 * s, mat('ff9fc8'), p, (0, 0, .34 * s), (1, 1, .9), seg=18, rings=12)
        sphere('Scoop2', .11 * s, mat('a7f3d0'), p, (0, 0, .5 * s), (1, 1, .9), seg=18, rings=12)
        sc = ['ef4444', 'facc15', '3b82f6', '22c55e', 'f472b6', 'ffffff']
        for i in range(14):
            a = i * 2.4; z = .52 + .07 * math.sin(i * 1.7); r = .11 * math.sqrt(max(0, 1 - ((z - .5) / .1) ** 2)) + .005
            box(f'Spr{i}', (.012 * s, .012 * s, .035 * s), mat(sc[i % 6]), p, (math.cos(a) * r * s, math.sin(a) * r * s, z * s), (a, .6, a * .7), bevel=0)
        sphere('Cherry', .04 * s, mat('dc2626'), p, (0, 0, .63 * s), seg=12, rings=8)
        tube('CherryStem', [(0, 0, .66 * s), (.02 * s, 0, .72 * s), (.05 * s, 0, .75 * s)], .006 * s, mat('15803d'), p)
    def popcorn(p, s):
        cyl('PopBox', .1 * s, .13 * s, .28 * s, mat('ffffff'), p, (0, 0, .14 * s), seg=4)
        for i in range(8):
            a = i / 8 * 2 * math.pi + R(22.5); r = .115 * s
            box(f'PopStripe{i}', (.03 * s, .005 * s, .28 * s), mat('ef4444'), p, (math.cos(a) * r, math.sin(a) * r, .14 * s), (0, R(-6), a + math.pi / 2), bevel=0)
        balls = [(math.cos(i * 2.1) * .07 * s, math.sin(i * 2.1) * .07 * s, (.3 + (i % 3) * .035) * s, .05 * s) for i in range(10)] + [(0, 0, .38 * s, .06 * s)]
        blob('Kernels', balls, mat('fff7d6'), p, res=.012 * s, thresh=.5)
        for i in range(5): sphere(f'Butter{i}', .02 * s, mat('fcd34d'), p, (math.cos(i * 1.3) * .06 * s, math.sin(i * 1.3) * .06 * s, .38 * s), seg=8, rings=6)
    def hotdog(p, s):
        sphere('Bun', 1, mat('e8b46a'), p, (0, 0, .07 * s), (.22 * s, .08 * s, .06 * s), seg=18, rings=10)
        sphere('Sausage', 1, mat('c2410c'), p, (0, 0, .11 * s), (.26 * s, .045 * s, .045 * s), seg=16, rings=10)
        tube('Mustard', [((-.2 + i * .04) * s, -.01 * s, (.15 + .015 * (-1) ** i) * s) for i in range(11)], .01 * s, mat('facc15'), p)
    def fruitcup(p, s):
        cyl('FCup', .08 * s, .11 * s, .2 * s, mat('ffffff', .45), p, (0, 0, .1 * s), seg=20, caps=True)
        for i in range(4):
            a = i * 1.57; cone(f'Straw{i}', .035 * s, .06 * s, mat('ef4444'), p, (math.cos(a) * .05 * s, math.sin(a) * .05 * s, .23 * s), (R(180), 0, 0), seg=10)
            cone(f'Leaf{i}', .03 * s, .015 * s, mat('16a34a'), p, (math.cos(a) * .05 * s, math.sin(a) * .05 * s, .265 * s), seg=6)
        for i in range(6): sphere(f'Grape{i}', .025 * s, mat('7c3aed'), p, (math.cos(i + .7) * .07 * s, math.sin(i + .7) * .07 * s, .21 * s), seg=8, rings=6)
        cyl('Kiwi', .045 * s, .045 * s, .012 * s, mat('84cc16'), p, (0, 0, .25 * s), (R(70), 0, 0), seg=16)
        cyl('Orange', .05 * s, .05 * s, .015 * s, mat('fb923c'), p, (.03 * s, .03 * s, .24 * s), (R(80), 0, R(60)), seg=16)
    def veggies(p, s):
        cyl('VCup', .08 * s, .1 * s, .18 * s, mat('fef3c7'), p, (0, 0, .09 * s), seg=18)
        torus('VBand', .095 * s, .008 * s, mat('22c55e'), p, (0, 0, .09 * s), seg=18, rseg=4)
        for i in range(6):
            a = i * 1.05; c = 'fb923c' if i % 2 == 0 else '4ade80'
            cyl(f'Stick{i}', .018 * s, .015 * s, .2 * s, mat(c), p, (math.cos(a) * .045 * s, math.sin(a) * .045 * s, .24 * s), (math.cos(a) * .2, math.sin(a) * .2, 0), seg=8)
    def cookie(p, s):
        cyl('Cookie', .19 * s, .19 * s, .045 * s, mat('d9a066'), p, (0, 0, .2 * s), (R(90), 0, 0), seg=28, bevel=.012 * s)
        cc = ['3f1d0b', 'ef4444', '3b82f6', 'facc15', '22c55e', 'f472b6']
        for i in range(12):
            a = i * 2.39; r = (.04 + (i % 4) * .035) * s
            sphere(f'Chip{i}', .018 * s, mat(cc[i % 6]), p, (math.cos(a) * r, -.025 * s, .2 * s + math.sin(a) * r), (1, .6, 1), seg=8, rings=6)
    def cupbase(p, s, liquid, h=.24):
        cyl('Cup', .07 * s, .085 * s, h * s, mat('ffffff', .38), p, (0, 0, h / 2 * s), seg=20, caps=True)
        cyl('Liquid', .064 * s, .077 * s, (h - .04) * s, mat(liquid), p, (0, 0, (h - .04) / 2 * s + .005 * s), seg=20)
    def straw(p, s, col, top=.36):
        tube('Straw', [(.02 * s, 0, .05 * s), (.03 * s, 0, .28 * s), (.045 * s, 0, top * s), (.09 * s, 0, (top + .03) * s)], .012 * s, mat(col), p)
    def lemonade(p, s):
        cupbase(p, s, 'ff9fc8'); straw(p, s, 'ef4444')
        cyl('LemonSlice', .05 * s, .05 * s, .012 * s, mat('fde047'), p, (-.07 * s, 0, .24 * s), (0, R(90), 0), seg=16)
        for i in range(2): box(f'Ice{i}', (.03 * s, .03 * s, .03 * s), mat('ffffff', .7), p, ((i - .5) * .04 * s, .02 * s, .2 * s), bevel=.004 * s)
    def smoothie(p, s):
        cupbase(p, s, 'f472b6'); straw(p, s, 'fde047', .4)
        blob('Whip', [(0, 0, .25 * s, .06 * s), (.02 * s, 0, .29 * s, .045 * s), (0, 0, .32 * s, .03 * s)], mat('ffffff'), p, res=.008 * s)
        cone('TopBerry', .03 * s, .06 * s, mat('dc2626'), p, (0, 0, .36 * s), (R(180), 0, 0), seg=10)
    def milk(p, s):
        box('Carton', (.13 * s, .13 * s, .2 * s), mat('8b5a2b'), p, (0, 0, .1 * s), bevel=.01 * s)
        for side in (-1, 1): box(f'Gable{side}', (.13 * s, .1 * s, .015 * s), mat('8b5a2b'), p, (0, side * .033 * s, .225 * s), (R(side * 45), 0, 0), bevel=0)
        box('Label', (.135 * s, .1 * s, .1 * s), mat('ffffff'), p, (0, 0, .1 * s), bevel=.005 * s)
        for i, (x, z) in enumerate(((-.03, .12), (.03, .08), (0, .13))): sphere(f'Spot{i}', 1, mat('1f1a3a'), p, (x * s, -.066 * s, z * s), (.018 * s, .006 * s, .014 * s), seg=8, rings=6)
        tube('MilkStraw', [(.03 * s, 0, .2 * s), (.03 * s, 0, .3 * s), (.06 * s, 0, .33 * s)], .01 * s, mat('3b82f6'), p)
    def water(p, s):
        cyl('Bottle', .055 * s, .055 * s, .24 * s, mat('7dd3fc', .55), p, (0, 0, .12 * s), seg=18, bevel=.012 * s)
        cyl('Neck', .055 * s, .025 * s, .05 * s, mat('7dd3fc', .55), p, (0, 0, .265 * s), seg=14)
        cyl('Cap', .028 * s, .028 * s, .03 * s, mat('2563eb'), p, (0, 0, .3 * s), seg=12)
        cyl('BLabel', .057 * s, .057 * s, .07 * s, mat('ffffff'), p, (0, 0, .12 * s), seg=18)
        torus('Wave', .058 * s, .006 * s, mat('38bdf8'), p, (0, 0, .12 * s), seg=18, rseg=4)
    def oj(p, s):
        cupbase(p, s, 'fb923c', .2); straw(p, s, '22c55e', .32)
        cyl('OSlice', .05 * s, .05 * s, .012 * s, mat('f97316'), p, (-.07 * s, 0, .2 * s), (0, R(90), 0), seg=16)
    def slushie(p, s):
        cyl('SCup', .075 * s, .09 * s, .22 * s, mat('ffffff'), p, (0, 0, .11 * s), seg=20)
        for i, c in enumerate(('3b82f6', 'ef4444', 'facc15')): torus(f'SBand{i}', .085 * s - i * .004 * s, .01 * s, mat(c), p, (0, 0, (.06 + i * .05) * s), seg=20, rseg=4)
        blob('Slush', [(-.03 * s, 0, .23 * s, .06 * s), (.03 * s, .02 * s, .24 * s, .06 * s), (0, -.02 * s, .27 * s, .05 * s)], mat('60a5fa'), p, res=.008 * s)
        sphere('SlushR', .04 * s, mat('f87171'), p, (.03 * s, -.03 * s, .27 * s), seg=10, rings=6)
        sphere('SlushY', .035 * s, mat('fde047'), p, (-.03 * s, .02 * s, .29 * s), seg=10, rings=6)
        sphere('Dome', .085 * s, mat('ffffff', .3), p, (0, 0, .22 * s), (1, 1, .9), seg=16, rings=10)
        straw(p, s, 'f472b6', .38)
    FOODS = {'pizza': pizza, 'icecream': icecream, 'popcorn': popcorn, 'hotdog': hotdog, 'fruit': fruitcup, 'veggies': veggies, 'cookie': cookie}
    DRINKS = {'lemonade': lemonade, 'smoothie': smoothie, 'milk': milk, 'water': water, 'oj': oj, 'slushie': slushie}
    for k, fn in FOODS.items(): fn(empty('Food_' + k), 1.0)
    for k, fn in DRINKS.items(): fn(empty('Drink_' + k), 1.0)

    # ================================================================ STANDS (front faces -Y = towards the path)
    def stand(name, title, body, trim, awnA, awnB, titleCol, roof_items, counter_items):
        S = empty(name)
        box('Counter', (3.4, 2.0, 1.1), mat(body), S, (0, 0, .55), bevel=.08)
        for i in range(7): box(f'Stripe{i}', (.22, .05, 1.0), mat(trim), S, (-1.5 + i * .5, -1.01, .55), bevel=.02)
        box('Top', (3.7, 2.3, .12), mat('b8742f'), S, (0, -.1, 1.16), bevel=.04)
        box('BackWall', (3.4, .2, 1.7), mat(trim), S, (0, .95, 2.0), bevel=.05)
        for x in (-1.75, 1.75):
            for y in (-1.05, .95): cyl(f'Post{x}{y}', .07, .07, 1.8, mat(WHITE), S, (x, y, 2.1), seg=12)
        box('Roof', (3.9, 2.5, .22), mat(trim), S, (0, -.05, 3.05), bevel=.06)
        for i in range(8):
            box(f'Awning{i}', (3.9 / 8 + .01, 1.15, .06), mat(awnA if i % 2 else awnB), S, (-3.9 / 2 + 3.9 / 16 + i * 3.9 / 8, -1.55, 2.72), (R(-28), 0, 0), bevel=0)
        for i in range(8): sphere(f'Scallop{i}', .25, mat(awnA if i % 2 else awnB), S, (-3.9 / 2 + 3.9 / 16 + i * 3.9 / 8, -2.05, 2.45), (1, .4, .7), seg=10, rings=6)
        box('SignBoard', (3.5, .16, .62), mat(WHITE), S, (0, -1.3, 3.45), bevel=.08)
        text('SignText', title, .42, mat(titleCol), S, (0, -1.4, 3.45))
        for fn, sc, loc in roof_items: g = empty(f'Roof_{fn.__name__}', loc, S); fn(g, sc)
        for i, (fn, sc) in enumerate(counter_items):
            g = empty(f'Show_{fn.__name__}', (-1.35 + i * (2.7 / max(1, len(counter_items) - 1)), -.75, 1.22), S); fn(g, sc)
        return S
    stand('Stand_food', 'SNACK SHACK', 'fff1dc', 'ef4444', 'ef4444', 'ffffff', 'e11d48',
          [(pizza, 4.2, (-1.05, .3, 3.16)), (icecream, 3.6, (1.15, .3, 3.16))],
          [(pizza, 1.1), (icecream, 1.1), (popcorn, 1.1), (hotdog, 1.1), (fruitcup, 1.1), (veggies, 1.1), (cookie, 1.0)])
    S = stand('Stand_drink', 'JUICE BAR', 'fff9c4', 'f59e0b', 'facc15', 'ffffff', 'f97316',
              [(lemonade, 6.5, (-.9, .3, 3.16)), (smoothie, 5.0, (1.15, .3, 3.16))],
              [(lemonade, 1.3), (smoothie, 1.3), (milk, 1.3), (water, 1.3), (oj, 1.3), (slushie, 1.3)])
    for x in (-1.25, 1.25):                 # lemon-slice decorations on the juice bar front
        cyl(f'LemonDeco{x}', .32, .32, .05, mat('fde047'), S, (x, -1.05, .62), (R(90), 0, 0), seg=24)
        cyl(f'LemonPith{x}', .26, .26, .06, mat('fef9c3'), S, (x, -1.06, .62), (R(90), 0, 0), seg=24)

    # ================================================================ PARK PROPS
    lp = empty('Lamp')
    cyl('LampBase', .22, .3, .35, mat('312e81'), lp, (0, 0, .17), seg=12, bevel=.04)
    cyl('LampPost', .08, .1, 3.5, mat('312e81'), lp, (0, 0, 2.0), seg=10)
    torus('LampRing', .13, .04, mat('ffcc00', gold=True), lp, (0, 0, 1.2), seg=14, rseg=6)
    sphere('LampGlobe', .32, mat('fff4b8', gold=True), lp, (0, 0, 3.95), seg=16, rings=10)
    cone('LampCap', .26, .22, mat('312e81'), lp, (0, 0, 4.32), seg=10)
    sphere('LampTop', .06, mat('ffcc00', gold=True), lp, (0, 0, 4.47), seg=8, rings=6)
    bm = bmesh.new(); v = [bm.verts.new(c) for c in ((.08, 0, 3.2), (.75, 0, 3.0), (.08, 0, 2.75))]; bm.faces.new(v)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.02); obj_from_bm('LampFlag', bm, mat(PINK), lp, smooth=False)
    tc = empty('TrashCan')
    cyl('TrashBody', .36, .32, .85, mat('22c55e'), tc, (0, 0, .43), seg=18, bevel=.04)
    torus('TrashBand', .35, .03, mat('15803d'), tc, (0, 0, .6), seg=18, rseg=6)
    sphere('TrashLid', .38, mat('15803d'), tc, (0, 0, .86), (1, 1, .35), seg=18, rings=8)
    sphere('TrashKnob', .07, mat(SUN), tc, (0, 0, .99), seg=8, rings=6)
    pt = empty('PicnicTable')
    box('TableTop', (1.9, .95, .09), mat('c98a4b'), pt, (0, 0, .76), bevel=.03)
    for y in (-.78, .78): box(f'Seat{y}', (1.9, .3, .07), mat('c98a4b'), pt, (0, y, .45), bevel=.025)
    tb = Batch()
    for x in (-.75, .75):
        for s2 in (-1, 1): tb.rod((x, s2 * .9, 0), (x, 0, .74), .05, mat('8a5322'), 6)
    tb.done('TableLegs', pt)
    cyl('UmbrellaPole', .04, .04, 2.5, mat(WHITE), pt, (0, 0, 1.3), seg=8)
    for ci, c in enumerate((RED, WHITE)):
        bm = bmesh.new(); top = bm.verts.new((0, 0, 2.55))
        for k in range(8):
            if k % 2 != ci: continue
            a0, a1 = k / 8 * 2 * math.pi, (k + 1) / 8 * 2 * math.pi
            v0 = bm.verts.new((math.cos(a0) * 1.4, math.sin(a0) * 1.4, 2.05)); v1 = bm.verts.new((math.cos(a1) * 1.4, math.sin(a1) * 1.4, 2.05))
            bm.faces.new((top, v0, v1))
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.03); obj_from_bm(f'Umbrella{ci}', bm, mat(c), pt, smooth=False)
    fo = empty('Fountain')
    cyl('Basin', 2.6, 2.7, .7, mat('cbd5e1'), fo, (0, 0, .35), seg=40, bevel=.08)
    cyl('BasinWater', 2.3, 2.3, .06, mat('4cc3ff'), fo, (0, 0, .66), seg=40)
    cyl('Pedestal', .3, .4, 1.5, mat('e2e8f0'), fo, (0, 0, 1.4), seg=16)
    cyl('Bowl', 1.0, .35, .35, mat('cbd5e1'), fo, (0, 0, 2.2), seg=28, bevel=.04)
    cyl('BowlWater', .9, .9, .05, mat('4cc3ff'), fo, (0, 0, 2.36), seg=28)
    sphere('Finial', .2, mat('ffcc00', gold=True), fo, (0, 0, 2.6), seg=12, rings=8)
    fw = empty('FountainWater', (0, 0, 0), fo)
    cone('Plume', .25, 1.1, mat('bae6fd', .6), fw, (0, 0, 3.2), seg=14)
    for i in range(6):
        a = i / 6 * 2 * math.pi; c, s2 = math.cos(a), math.sin(a)
        tube(f'Jet{i}', [(c * .9, s2 * .9, 2.35), (c * 1.5, s2 * 1.5, 2.1), (c * 2.0, s2 * 2.0, .75)], .06, mat('bae6fd', .6), fw)
    def arch(name, title, half, height, both=False, tsize=.55):
        A = empty(name); cols = (PINK, WHITE) if 'gate' not in name else (GRAPE, SUN)
        for x in (-half, half):
            n_ = int(height / .5)
            for k in range(n_): cyl(f'Pil{x}_{k}', .42, .42, .5, mat(cols[k % 2]), A, (x, 0, .25 + k * .5), seg=16)
            sphere(f'PilTop{x}', .55, mat(SUN), A, (x, 0, height + .3), seg=16, rings=10)
            for j, c in enumerate((PINK, SKY, LIME)):
                sphere(f'Bal{x}{j}', .38, mat(c), A, (x + (j - 1) * .45, 0, height + 1.2 + (j % 2) * .35), (1, 1, 1.2), seg=12, rings=8)
                rod(f'BalStr{x}{j}', (x, 0, height + .6), (x + (j - 1) * .45, 0, height + .85 + (j % 2) * .35), .012, mat('6b7280'), A)
        box('Banner', (2 * half + .4, .4, 1.4 * (tsize / .55)), mat(GRAPE if 'gate' not in name else PINK), A, (0, 0, height - .2), bevel=.12)
        text('Title', title, tsize, mat(SUN), A, (0, -.25, height - .2))
        if both: text('TitleBack', title, tsize, mat(SUN), A, (0, .25, height - .2), rot=(R(90), 0, R(180)))
        star('ArchStar', .5 * (tsize / .55), .1, mat(SUN), A, (0, 0, height + .9 * (tsize / .55)))
        return A
    arch('Arch_gate', 'SMARTY PARK', 6.2, 6.5, True, .95)
    for nm, t in (('Arch_play', 'PLAYGROUND'), ('Arch_fair', 'FAIRGROUND'), ('Arch_thrill', 'THRILL ZONE'), ('Arch_garden', 'FLOWER GARDEN'), ('Arch_pond', 'DUCK POND')):
        arch(nm, t, 4.4, 5.0, True, .5 if len(t) < 12 else .42)
    tb_ = empty('TicketBooth')
    box('BoothBody', (2.2, 2.0, 2.4), mat('fbcfe8'), tb_, (0, 0, 1.2), bevel=.1)
    box('BoothWindow', (1.4, .1, .8), mat('c4f1ff'), tb_, (0, -1.0, 1.55), bevel=.05)
    cone('BoothRoof', 1.9, 1.0, mat(PINK), tb_, (0, 0, 2.9), (0, 0, R(45)), seg=4)
    box('BoothSign', (1.8, .12, .45), mat(WHITE), tb_, (0, -1.05, 2.25), bevel=.05)
    text('BoothText', 'TICKETS', .28, mat(PINK), tb_, (0, -1.13, 2.25))
    fb = empty('FlowerBed')
    box('BedBox', (3.0, 1.2, .42), mat('a0612e'), fb, (0, 0, .21), bevel=.05)
    box('BedSoil', (2.8, 1.0, .05), mat('5b3a1e'), fb, (0, 0, .42), bevel=0)
    fcs = ['ff5fa2', 'ffd23f', 'ffffff', '8b5cf6', 'ff8a3d', 'ef4444']
    for i in range(14):
        x = -1.2 + (i % 7) * .4; y = -.25 if i < 7 else .25
        tube(f'BStem{i}', [(x, y, .42), (x, y, .62)], .02, mat('3fa83d'), fb)
        c = fcs[(i * 5) % 6]
        for k in range(5):
            a = k / 5 * 2 * math.pi; sphere(f'BP{i}{k}', 1, mat(c), fb, (x + math.cos(a) * .07, y + math.sin(a) * .07, .65), (.07, .07, .025), seg=8, rings=6)
        sphere(f'BC{i}', .04, mat(SUN if c != 'ffd23f' else TANG), fb, (x, y, .67), seg=8, rings=6)
    lpd = empty('LilyPad')
    bm = bmesh.new(); c0 = bm.verts.new((0, 0, 0)); rim = [bm.verts.new((math.cos(a) * .8, math.sin(a) * .8, 0)) for a in [R(20 + k * 340 / 20) for k in range(21)]]
    for k in range(20): bm.faces.new((c0, rim[k], rim[k + 1]))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.04); obj_from_bm('Pad', bm, mat('22a06b'), lpd, smooth=False)
    for k in range(6):
        a = k / 6 * 2 * math.pi; sphere(f'LP{k}', 1, mat('f9a8d4'), lpd, (math.cos(a) * .1 + .2, math.sin(a) * .1, .08), (.09, .05, .05), seg=8, rings=6).rotation_euler = (0, 0, a)
    sphere('LPC', .05, mat(SUN), lpd, (.2, 0, .1), seg=8, rings=6)
    mb = empty('MapBoard')
    for x in (-1.3, 1.3): cyl(f'MBPost{x}', .1, .1, 3.0, mat('312e81'), mb, (x, .05, 1.5), seg=10)
    box('MBBoard', (3.0, .15, 2.1), mat('0ea5e9'), mb, (0, 0, 2.0), bevel=.08)
    box('MBFace', (2.7, .05, 1.6), mat('56c447'), mb, (0, -.08, 1.9), bevel=.03)
    text('MBTitle', 'PARK MAP', .3, mat(WHITE), mb, (0, -.1, 2.85))
    for z in L['zones']:
        col = {'hub': 'ffd23f', 'play': '38bdf8', 'fair': 'ff8a3d', 'thrill': 'ef4444', 'food': 'f472b6', 'pond': '0ea5e9', 'garden': 'a855f7', 'gate': 'ffffff'}[z['id']]
        cyl(f'MBDot{z["id"]}', .16, .16, .05, mat(col), mb, (z['x'] / 80 * 1.25, -.12, 1.9 - z['z'] / 80 * .75), (R(90), 0, 0), seg=14)
    star('MBYouAreHere', .12, .03, mat('e11d48'), mb, (L['mapboard']['x'] / 80 * 1.25, -.14, 1.9 - L['mapboard']['z'] / 80 * .75))
