"""Communications satellites of the Türksat fleet: one builder, a table of platforms.
python3 comsat.py out.glb --sat sb2000|sb3000|sb4000|ds2000|e3000a|e3000b|t6a [--fast]
Body axes: +Z = to the Earth (feeds), +-X = north / south (radiators, wings), +-Y = east / west (big reflectors)."""
from satkit import *
S = sys.argv[sys.argv.index('--sat') + 1]
P = dict(
    # Spacebus 2000 (1A, 1B, 1C)      W = north-south, D = east-west, H = height; dish: side, radius, focal length, offset
    sb2000=dict(W=1.64, D=1.46, H=2.35, skin='Gold MLI', top='Gold MLI', k=3, pw=2.30, ph=1.62, cells='Blue cells', dishes=[(1, 1.02, 1.95), (-1, 1.02, 1.95)], dishmat='White paint', tanks=(2, .55, .05), tube=.60, twt=(2, 5), horns=5, tops=[], ring=.597),
    sb3000=dict(W=1.80, D=2.30, H=2.90, skin='Black Kapton', top='Black Kapton', k=4, pw=2.45, ph=1.95, cells='Navy cells', dishes=[(1, 1.15, 2.4), (-1, 1.15, 2.4)], dishmat='White paint', tanks=(2, .56, .30), tube=.62, twt=(2, 7), horns=7, tops=[(-.42, -.35, .46), (.42, .35, .46)], ring=.832),
    sb4000=dict(W=1.90, D=2.25, H=2.75, skin='Black Kapton', top='Gold MLI', k=3, pw=2.75, ph=2.25, cells='Navy cells', dishes=[(1, 1.20, 2.3), (-1, 1.20, 2.3)], dishmat='CFRP', tanks=(2, .57, .22), tube=.64, twt=(2, 7), horns=7, tops=[(0, -.1, .42)], ring=.832),
    ds2000=dict(W=2.20, D=2.30, H=2.55, skin='Gold MLI', top='Black Kapton', k=4, pw=2.35, ph=2.35, cells='Blue cells', dishes=[(1, 1.10, 2.15), (-1, 1.10, 2.15)], dishmat='White paint', tanks=(2, .58, .12), tube=.66, twt=(2, 8), horns=5, tops=[(0, 0, .62)], ring=.597),
    e3000a=dict(W=2.10, D=2.20, H=3.10, skin='Gold MLI', top='Black Kapton', k=5, pw=2.35, ph=2.60, cells='Navy cells', dishes=[(1, 1.20, 2.6), (-1, 1.20, 2.6)], dishmat='CFRP', tanks=(2, .33, .62), tube=.66, twt=(2, 9), horns=6, tops=[(-.52, 0, .40), (.52, 0, .40)], ring=.832, electric=True),
    e3000b=dict(W=2.10, D=2.35, H=3.40, skin='Black Kapton', top='Gold MLI', k=5, pw=2.35, ph=2.60, cells='Navy cells', dishes=[(1, 1.02, 2.5, -1.08), (1, 1.02, 2.5, 1.08), (-1, 1.02, 2.5, -1.08), (-1, 1.02, 2.5, 1.08)], dishmat='White paint', tanks=(2, .33, .62), tube=.66, twt=(2, 10), horns=12, tops=[(0, 0, .42)], ring=.832, electric=True),
    t6a=dict(W=2.10, D=2.20, H=2.85, skin='Black Kapton', top='Gold MLI', k=3, pw=2.70, ph=2.45, cells='Navy cells', dishes=[(1, 1.18, 2.35), (-1, 1.18, 2.35)], dishmat='White paint', tanks=(2, .57, .22), tube=.64, twt=(2, 8), horns=7, tops=[(.30, -.25, .44)], ring=.597, flag=True))[S]
W, D, H, EL = P['W'], P['D'], P['H'], P.get('electric'); T = P['tube']; X1 = W / 2; Y1 = D / 2

# ================================================================ body
part('Satellite_Body', 'Body_Core'); tube(.02, H - .06, T, a0=deg(20), a1=deg(340)); adapter(0, P['ring'] + .035)
for z, h in ((H * .50, .62 if EL else T + .02),): deck(z, W - .10, D - .10, 1, None, .024, T + .01); 
for s in (-1, 1):                                                                       # shear webs between the tube and the walls
    for a in (0, pi / 2):
        e = A3(math.cos(a), math.sin(a), 0) * s; L = (X1 if a == 0 else Y1) - T - .06
        for z0, z1 in ((.05, H * .5 - .02), (H * .5 + .02, H - .06)):
            c = e * (T + .02 + L / 2) + A3(0, 0, (z0 + z1) / 2); q = np.cross(ez_, e); hs = [rect(L * .5, (z1 - z0) * .22, 0, k * (z1 - z0) * .30, r=.04) for k in (-1, 0, 1)] if L > .22 else []; slab(rect(L, z1 - z0), c, e, ez_, .020, 'Honeycomb', holes=hs, b=.002); bolt_rect(c + np.cross(e, ez_) * .010, e, ez_, L * .9, (z1 - z0) * .97, 3, 9, .0030)
for x in (-1, 1):
    for y in (-1, 1):                                                                   # corner posts with brackets
        c = A3(x * (X1 - .05), y * (Y1 - .05), 0); tb([c + (0, 0, .02), c + (0, 0, H - .02)], .017, 'CFRP', 12)
        for z in np.linspace(.06, H - .06, 7): bx(c + (0, 0, z), (.055, .055, .035), 'Alodine', None, .002)
wires([(T + .03, .10, .1), (T + .05, .14, H * .3), (T + .04, .10, H * .6), (T + .05, .16, H - .12)], .016, 9); wires([(-T - .03, -.10, .1), (-T - .05, -.14, H * .4), (-T - .05, -.16, H - .12)], .014, 8)
for s, nm in ((1, 'East'), (-1, 'West')):
    part('Satellite_Body', f'Body_Wall_{nm}', (0, s * 2.7, 0)); n = A3(0, s, 0); c = A3(0, s * Y1, H / 2); wall(c, n, W - .02, H - .02, P['skin'], pipes=0)
    R = np.stack(frame(n)[1:] + frame(n)[:1], 1); u = R[:, 0]
    bx(c + n * .02 - ez_ * H * .30 + u * W * .30, (.26, .20, .02), 'Aluminium', R); grid(flat(c + n * .031 - ez_ * H * .30 + u * W * .30, u, ez_, .24, .18, 2, 2), 'White paint'); [dsub(c + n * .022 - ez_ * H * .30 - u * W * (.20 + .09 * k), n, u, .05) for k in range(3)]
    for q in (-1, 1): lt(c + n * .004 + u * q * W * .33 + ez_ * H * .02, n, [(.05, 0), (.05, .02), (.03, .026), (.03, .05), (0, .052)], 'Titanium', 28)       # hold-down points of the folded reflector
    for q in (-1, 1): sun_sensor(c + n * .012 + u * q * W * .40 + ez_ * H * .44, n)
    if P.get('flag') and s < 0: bx(c + n * .016 + ez_ * H * .30, (.64, .44, .006), 'Aluminium', R); decal(c + n * .0205 + ez_ * H * .30, n, ez_, .60, .40); bolt_rect(c + n * .019 + ez_ * H * .30, u, ez_, .62, .42, 5, 4, .003)
part('Satellite_Body', 'Body_Earth_Deck', (0, 0, H * .95 + .6)); deck(H, W, D, 1, P['top']); bolt_rect((0, 0, H - .03), ex_, -ey_, W * .9, D * .9, 12, 12, .003)
for x in (-1, 1):
    for y in (-1, 1): bx((x * (X1 - .07), y * (Y1 - .07), H + .022), (.09, .09, .014), 'Titanium'); bolt_circle((x * (X1 - .07), y * (Y1 - .07), H + .029), ez_, .03, 6, .003)
part('Satellite_Body', 'Body_Base_Deck', (0, 0, -.55)); deck(0, W, D, -1, P['skin'], hole=T + .03)
for x in (-1, 1):
    for y in (-1, 1):                                                                   # ten-newton thrusters in pairs at the corners, fuel service panel
        c = A3(x * (X1 - .16), y * (Y1 - .16), -.03); bx(c + (0, 0, -.02), (.17, .17, .012), 'Aluminium'); [nozzle(c + A3(k * .04 * x, -k * .04 * y, -.03), unit(A3(x * (.35 if k > 0 else .1), y * (.1 if k > 0 else .35), -1)), .10) for k in (-1, 1)]
bx((0, Y1 - .22, -.035), (.40, .16, .03), 'Aluminium'); [lt((-.15 + k * .06, Y1 - .22, -.05), -ez_, [(.014, 0), (.014, .018), (.010, .02), (.010, .045), (0, .046)], 'Steel', 16) for k in range(6)]

# ================================================================ north and south: radiators outside, amplifiers inside
def payload(s, nm):
    part('Transponders', f'Payload_{nm}', (s * 1.0, 0, 0)); n = A3(s, 0, 0); c = A3(s * X1, 0, H / 2); wall(c, n, D - .02, H - .02, 'OSR radiator', osr=(.86, .84), border=P['skin'], pipes=0, harness=False)
    u, i = A3(0, 1, 0), -n; q = c + i * .030; cols, rows = P['twt']; h0, h1 = -H * .42, H * .14
    for k in range(7): z = h0 + (h1 - h0) * (k + .5) / 7; bx(q + i * .006 + ez_ * z, (.012, D * .92, .030), 'Aluminium', None, .002)       # heat pipes across the wall
    for a in range(cols):
        for b in range(rows):
            y = (a - (cols - 1) / 2) * D * .46; z = h0 + (h1 - h0) * (b + .5) / rows; g = 1 if a else -1; twt(q + i * .014 + u * (y + g * .05) + ez_ * z, u * g, i, .36); ebox(q + i * .055 + u * (y - g * D * .165) + ez_ * z, ((h1 - h0) / rows * .72, .13, .075), 'Box alodine' if b % 2 else 'Box black', np.stack([ez_, np.cross(i, ez_), i], 1), 1, False)
            rectube([q + i * .034 + u * (y + g * .11) + ez_ * z, q + i * .075 + u * (y + g * .13) + ez_ * (z + .01), q + i * (.080 + .012 * b) + u * (y * .55 + g * (.02 + .013 * b)) + ez_ * (z + .06), q + i * (.080 + .012 * b) + u * (y * .55 + g * (.02 + .013 * b)) + ez_ * (h1 + .05)], .020, .011, 'Aluminium', i, 6, True)
    for a in (-1, 1):
        filterbank(q + i * .012 + u * a * D * .235 + ez_ * (H * .235), u, i, 6, .023, .085); filterbank(q + i * .012 + u * a * D * .235 + ez_ * (H * .375), u, i, 5, .026, .075, 'Alodine')
        rectube([q + i * .035 + u * a * D * .06 + ez_ * H * .235, q + i * .06 + u * a * D * .03 + ez_ * H * .30, q + i * .06 + u * a * D * .03 + ez_ * (H * .5 - .05)], .024, .013, 'Aluminium', i)
    wires([q + i * .10 + u * D * .44 + ez_ * h0, q + i * .11 + u * D * .455 + ez_ * -H * .1, q + i * .10 + u * D * .45 + ez_ * H * .3], .014, 8); wires([q + i * .10 - u * D * .44 + ez_ * h0, q + i * .11 - u * D * .455, q + i * .10 - u * D * .45 + ez_ * H * .3], .014, 8)
    ebox(q + i * .06 + ez_ * H * .455, (.30, .10, .10), 'Box grey', None, 3, False)
payload(1, 'North'); payload(-1, 'South')

# ================================================================ solar wings
for s, nm in ((1, 'North'), (-1, 'South')):
    part('Solar_Wings', f'Solar_Wing_{nm}', (s * 2.7, 0, 0)); n = unit(A3(0, -.72, .69)); wing((s * (X1 + .03), 0, H * .46), (s, 0, 0), n, P['k'], P['pw'], P['ph'], cells=P['cells'])
    lt((s * (X1 - .10), 0, H * .46), (s, 0, 0), [(0, 0), (.085, 0), (.085, .10), (.11, .10), (.11, .125), (0, .125)], 'Aluminium', 36)

# ================================================================ reflectors and feeds
foc = []
for i, dd in enumerate(P['dishes']):
    s, a, f = dd[:3]; xo = dd[3] if len(dd) > 3 else 0.; F = A3(xo * .62, s * (Y1 + .10), H + .16); clear = .30; part('Dish_Antennas', f'Reflector_{"East" if s > 0 else "West"}_{i + 1}', (xo * .25, s * 4.2, -.2)); ax = unit(A3(-xo * .10, s * .045, 1)); offset_dish(F, (xo * .0, s, 0), f, a + clear, a, P['dishmat'], 'CFRP', ax, shaped=.006 if P['dishmat'] != 'White paint' else .004, hinge_at=(xo * .8, s * (Y1 + .03), H - f + .12), seed=i + 1); foc.append((F, s, f, a, xo))
for i, (x, y, a) in enumerate(P['tops']):                                              # steerable dishes on the Earth deck: gimbal, tower, sub-reflector
    part('Dish_Antennas', f'Deck_Antenna_{i + 1}', (x * .8, y * .8, H * .95 + 1.7)); q = A3(x, y, H + .016); d = unit(A3(x * .22, y * .25 + .06, 1)); lt(q, ez_, [(0, 0), (.16, 0), (.16, .010), (.10, .014), (.10, .10), (.075, .11), (.075, .22), (0, .22)], 'Aluminium', 44); bolt_circle(q + ez_ * .010, ez_, .14, 12, .003)
    for k in range(3): g = k * 2.094 + .5; strut(q + polar(.15, g, .01), q + polar(.075, g, .20), .010, 'CFRP', 'Titanium', 12, False)
    g0 = q + ez_ * .27; bx(g0, (.13, .11, .11), 'Alodine'); cy(g0 - ex_ * .10, g0 + ex_ * .10, .038, 'Black anodised', 28); cy(g0 - ey_ * .09, g0 + ey_ * .09, .030, 'Steel', 24); dish(g0 + d * .15, d, a * 2, .40, 'White paint', 'CFRP', 12); tb([g0 + (.05, .06, 0), g0 + (.10, .10, .04), g0 + d * .14 + (.04, .03, 0)], .007, 'Copper', 8, 8); wires([q + (.12, .05, .02), q + (.13, .07, .15), g0 + (.07, .05, .02)], .007, 4)
FEED = 'Feed_Antennas' if S in ('sb2000', 'sb3000', 'sb4000', 't6a') else 'Dish_Antennas'
part(FEED, 'Feed_Tower', (0, 0, H * .95 + 1.15))
for F, s, f, a, xo in foc:
    tgt = A3(xo * .62 + xo * .2, s * (Y1 + .10 + .30 + a), H - f + .35); d = unit(tgt - F); B = basis(d); many = P['horns']; r = .046 if many < 12 else .026; b0 = A3(xo * .62, s * (Y1 - .16), H + .02)
    pts = [(0, 0)] + [(r * 2.35 * math.cos(k * pi / 3), r * 2.35 * math.sin(k * pi / 3)) for k in range(6)] + [(r * 4.5 * math.cos(k * pi / 6), r * 4.5 * math.sin(k * pi / 6)) for k in range(12)]; pts = pts[:many]; L = r * 3.6
    for x, y in pts: horn(F + B @ A3(x, y, 0), d, r, L, 'Alodine', 9 if many < 12 else 4, n=48 if many < 12 else 28)
    w = r * (8.5 if many > 7 else 6.4); slab(rect(w * 1.2, w * 1.2, r=.02), F - d * (L * .55), B[:, 0], B[:, 1], .010, 'Aluminium', holes=[circle(r * .92, 24, x, y) for x, y in pts], b=.001); bolt_rect(F - d * (L * .55 - .005), B[:, 0], B[:, 1], w * 1.1, w * 1.1, 6, 6, .0026)
    for x in (-1, 1): [strut(F - d * L * .56 + B @ A3(x * w * .52, y * w * .5, 0), b0 + A3(x * w * .7, -s * (.02 if y < 0 else .22), 0), .011, 'CFRP', 'Titanium', 14) for y in (-1, 1)]
    bx(b0 + A3(0, -s * .10, .0), (w * 1.7, .36, .014), 'Aluminium')
    for k, (x, y) in enumerate(pts[:4]): p0 = F + B @ A3(x, y, 0) - d * L * 1.45; rectube([p0, p0 - d * .06, A3(p0[0], p0[1] - s * .12, H + .10), A3(p0[0] + (k - 1.5) * .02, s * (Y1 - .42), H + .07), A3(p0[0] + (k - 1.5) * .02, s * (Y1 - .52), H + .02)], .020, .011, 'Aluminium', ex_)
tw = 'Small_Antennas' if S == 'ds2000' else 'Rear_Boom' if EL else FEED
part(tw, 'Command_Antennas', (.0, 0, H * .95 + 2.3) if tw != FEED else (0, 0, H * .95 + 1.15)); tc_horn((X1 - .18, -Y1 + .22, H + .016), (0, 0, 1), .05, .13, .42); tc_horn((-X1 + .18, Y1 - .22, H + .016), (0, 0, 1), .05, .13, .32)
bx((X1 - .35, -Y1 + .24, H + .07), (.12, .12, .10), 'Box black'); lt((X1 - .35, -Y1 + .24, H + .12), ez_, [(.045, 0), (.045, .05), (.036, .055), (0, .045)], 'Black anodised', 28)       # Earth sensor
if tw != FEED: part(tw, 'Command_Antenna_Aft', (0, 0, -1.7)); tc_horn((X1 - .30, Y1 - .55, -.03), (0, 0, -1), .05, .13, .45); tc_horn((-X1 + .30, -Y1 + .55, -.03), (0, 0, -1), .05, .13, .35)

# ================================================================ propulsion
if EL:
    for i in range(2): part('Propellant_Tanks', f'Xenon_Tank_{i + 1}', (0, 0, H * .62 + .55 + (1 - i) * .15)); c = A3(0, (.0), H * (.29 if i == 0 else .72)); tank(c, .36, .52 if H > 3 else .4, mat='Xenon CFRP', strap='Alodine'); [ring(c + ez_ * z, ez_, .362, .002, 'Kapton tape', 72, 6) for z in np.linspace(-.24, .24, 7)]
    for k in range(4): a = k * pi / 2 + pi / 4; part('Propellant_Tanks', 'Xenon_Tank_1'); tb([polar(.02, a, H * .29 - .66), polar(.12, a, .16), polar(.36, a, .10), polar(T - .06, a, .07)], .006, 'Steel', 8, 8)
    part('Propellant_Tanks', 'Xenon_Regulator', (0, 0, H * .62 - .35)); lt((0, 0, H * .505), ez_, [(0, -.03), (.30, -.03), (.30, -.018), (0, -.018)], 'Honeycomb', 60); [lt(polar(.16, k * pi / 2, H * .505 - .018), ez_, [(.03, 0), (.03, .05), (.02, .055), (.02, .10), (0, .10)], 'Steel', 20) for k in range(4)]; bx((0, 0, H * .505 + .02), (.12, .12, .07), 'Box grey')
    part('Satellite_Body', 'Electric_Engines', (0, 0, -1.25))
    for s in (-1, 1):                                                                   # ion engines on jointed arms
        for g in (-1, 1): p0 = A3(g * .55, s * (Y1 - .10), -.05); j1 = p0 + A3(g * .10, s * .32, -.12); j2 = j1 + A3(g * .02, s * .16, -.42); d = unit(A3(-g * .10, -s * .30, -1)); [lt(q, ex_, [(0, -.055), (.048, -.055), (.048, .055), (0, .055)], 'Alodine', 32) for q in (p0, j1, j2)]; [cy(a, b, .026, 'CFRP', 22) for a, b in ((p0, j1), (j1, j2))]; [bolt_circle(q + ex_ * .055, ex_, .036, 6, .0024) for q in (p0, j1, j2)]; ion(j2 + d * .20, d, .085); wires([p0 + (.03, 0, .02), j1 + (.05, 0, .05), j1 * .5 + j2 * .5 + (.06, 0, 0), j2 + d * .05 + (.05, 0, 0)], .009, 5); tb([p0 - (.03, 0, 0), j1 - (.045, 0, -.03), j2 - (.045, 0, 0), j2 + d * .10], .004, 'Steel', 8, 8)
else:
    r, L = P['tanks'][1:]; zs = (.10 + r, H - .16 - r) if L < .1 else (.08 + r + L / 2 * .6, H - .14 - r - L / 2 * .6); L2 = min(L, (H - .30 - 4 * r) / 2) if L else 0; L2 = max(L2, .02); zs = (.10 + r + L2 / 2, H - .16 - r - L2 / 2)
    for i, z in enumerate(zs): part('Propellant_Tanks', f'Propellant_Tank_{i + 1}', (0, 0, H * .40 + .30 + i * .18)); tank((0, 0, z), min(r, T - .055), L2)
    part('Propellant_Tanks', 'Helium_Tank_A', (-.9, -1.1, -.10)); r_ = min(.15, (math.hypot(X1, Y1) - T - .10) * .42); q = A3(-(X1 - .07 - r_), -(Y1 - .07 - r_), H * .74); tank(q, r_, .30, mat='Xenon CFRP'); part('Propellant_Tanks', 'Helium_Tank_B', (.9, 1.1, -.10)); tank(q * A3(-1, -1, 1), r_, .30, mat='Xenon CFRP')
MAIN = 'Main_Engine' if S in ('sb2000', 'sb3000', 'sb4000', 't6a') else 'Satellite_Body'
if not EL:
    part(MAIN, 'Apogee_Engine', (0, 0, -1.55)); apogee((0, 0, -.02), (0, 0, -1), .62); lt((0, 0, .02), ez_, [(.16, 0), (T - .06, 0), (T - .06, .010), (.16, .010)], 'Honeycomb', 96, closed=True); blanket(around([(.20, -.004), (T - .07, -.006)], n=140, m=26), 'Gold MLI', .008, .12, flip=False)
    for k in range(8): a = k * pi / 4 + .2; bx(polar(T * .62, a, .05), (.07, .05, .06), 'Steel' if k % 2 else 'Alodine', rotz(a)); tb([polar(T * .62, a, .08), polar(T * .55, a + .2, .12), polar(T * .48, a + .5, .07), polar(T * .62, a + pi / 4, .08)], .0045, 'Steel', 8, 8)

# ================================================================ electronics bays (east and west of the tube)
zf = .035
for i in range(4):
    x, y = (1 if i in (0, 3) else -1), (1 if i < 2 else -1); part('Reaction_Wheels', f'Reaction_Wheel_{i + 1}', (x * .75, y * 1.0, -.35)); R_ = min(.145, (min(X1, Y1) - .10) * .22); c = A3(x * (X1 - .10 - R_ * 1.1), y * (Y1 - .12 - R_ * 1.1), zf + .23); d = unit(A3(x * .45, y * .45, .75)); wheel(c, d, R_, up=np.cross(d, ez_)); [strut(c + basis(d, np.cross(d, ez_)) @ polar(R_ * 1.05, k * 2.09 + .4) - d * R_ * .5, A3(c[0] + .10 * math.cos(k * 2.09), c[1] + .10 * math.sin(k * 2.09), zf), .009, 'Titanium', 'Titanium', 12, False) for k in range(3)]
g = (Y1 - T); zb = H * .5 + .02; k = min(1.15, g / .42)
part('Computers', 'Flight_Computer', (.15, 1.45, .55)); computer((.18, Y1 - g * .46, zb + .16), (.34 * k, .22 * k, .24 * k), rotz(pi)); wires([(.18, Y1 - g * .75, zb + .10), (.05, Y1 - g * .85, zb + .05), (-.2, Y1 - g * .8, zb + .03)], .010, 6)
part('Computers', 'Payload_Computer', (-.15, 1.45, .55)); ebox((-.30, Y1 - g * .46, zb + .12), (.28 * k, .20 * k, .18 * k), 'Box white', rotz(pi), 4, fins=True); ebox((-.30, Y1 - g * .46, zb + .30), (.24 * k, .18 * k, .12 * k), 'Box alodine', rotz(pi), 3, False)
part('Computers', 'Power_Unit', (.0, -1.45, .55)); power_unit((-.22, -Y1 + g * .46, zb + .15), (.36 * k, .22 * k, .20 * k)); ebox((.28, -Y1 + g * .46, zb + .12), (.26 * k, .20 * k, .18 * k), 'Box black', None, 3, fins=True); gyro((.28, -Y1 + g * .46, zb + .36), .15)
for i, s in enumerate((1, -1)):
    part('Batteries', f'Battery_{i + 1}', (0, s * 1.35, -.15)); c = A3(0, s * (Y1 - g * .48), H * .5 - .27 if EL else H * .5 - .25); battery(c, (.52 * min(k, 1.05), .24 * k, .19), rotz(0 if s > 0 else pi), 12, 5)
save(size_of({'sb2000': 'turksat-1b', 'sb3000': 'turksat-2a', 'sb4000': 'turksat-3a', 'ds2000': 'turksat-4a', 'e3000a': 'turksat-5a', 'e3000b': 'turksat-5b', 't6a': 'turksat-6a'}[S]))
