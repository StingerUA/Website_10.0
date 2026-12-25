"""Sputnik 1 (1957): 58 cm polished sphere, nose along +X, four rod antennas swept back, silver-zinc battery with the transmitter in its middle, fan."""
from satkit import *
G = lambda x, y, z: (x, -z, y); R = .290; X = ex_
hdkit.LIB.update({'Polished aluminium': hdkit._plain((.90, .905, .915), 1., .055), 'AMG alloy': hdkit._machined((.72, .73, .74), 21, .34)})
cap = lambda r, a0, a1, n=40: [(r * math.sin(t), r * math.cos(t)) for t in np.linspace(a0, a1, n)]          # (radius, height) from the pole down
def half(r0, r1, s, a1=pi / 2, mat='Polished aluminium', inn='AMG alloy', hole=.0):
    o = cap(r0, hole, a1); i = cap(r1, hole, a1); lt((0, 0, 0), X * s, o[::-1], mat, 160); lt((0, 0, 0), X * s, i, inn, 160); lt((0, 0, 0), X * s, [i[-1], o[-1]], inn, 160)
part('Front_Shell', ex=G(.95, 0, 0)); half(R + .004, R + .003, 1, deg(82)); lt((0, 0, 0), X, [((R + .0046) * math.sin(deg(82)), (R + .0046) * math.cos(deg(82)) - .003), ((R + .0046) * math.sin(deg(80)), (R + .0046) * math.cos(deg(80)))], 'AMG alloy', 160)
for k in range(12): a = k * pi / 6 + .13; d = unit(A3(math.cos(deg(78)), math.sin(deg(78)) * math.cos(a), math.sin(deg(78)) * math.sin(a))); lt(d * (R + .004), d, [(.005, 0), (.0045, .0012), (.001, .0012), (.001, .0004), (0, .0004)], 'Steel', 16)
part('Inner_Pressure_Shell', ex=G(.45, 0, 0)); half(R - .002, R - .004, 1, pi / 2, 'AMG alloy')
lt((0, 0, 0), X, [(R - .004, .0), (R + .012, 0), (R + .012, .0055), (R + .001, .0075), (R - .004, .0075)], 'AMG alloy', 160, closed=True)
for k in range(36): a = k * pi / 18; p = A3(.0055, (R + .006) * math.cos(a), (R + .006) * math.sin(a)); bolt_at([p], X, .0022, 'Steel')
for k in range(6): a = k * pi / 3 + .3; tb([A3(R * .98 * math.cos(t) * .985, R * .985 * math.sin(t) * math.cos(a), R * .985 * math.sin(t) * math.sin(a)) for t in np.linspace(.25, 1.5, 24)], .0035, 'AMG alloy', 8)
for t in (.5, .95): ring((R * .985 * math.cos(t), 0, 0), X, R * .985 * math.sin(t), .0035, 'AMG alloy', 120, 8)
part('Rear_Hemisphere', ex=G(-.75, 0, 0)); half(R, R - .003, -1, pi / 2); lt((0, 0, 0), X, [(R - .004, -.0065), (R + .012, -.0065), (R + .012, -.0008), (R - .004, -.0008)], 'AMG alloy', 160, closed=True)
for k in range(36): a = k * pi / 18; p = A3(-.0065, (R + .006) * math.cos(a), (R + .006) * math.sin(a)); lt(p, -X, [(.0042, 0), (.0042, .0035), (.0024, .0040), (.0024, .006), (0, .006)], 'Steel', 6)
ring((-.0036, 0, 0), X, R - .001, .0018, 'Rubber', 160, 8)                 # rubber gasket
lt((-R + .002, 0, 0), -X, [(.026, -.004), (.026, .003), (.016, .006), (.013, .007), (.013, .020), (.009, .022), (.009, .030), (0, .030)], 'Steel', 40); bolt_circle((-R - .001, 0, 0), -X, .021, 6, .0018)        # nitrogen filling valve
for k in range(4): a = k * pi / 2 + pi / 4; tb([A3(-R * .985 * math.cos(t), R * .985 * math.sin(t) * math.cos(a), R * .985 * math.sin(t) * math.sin(a)) for t in np.linspace(.2, 1.5, 24)], .0035, 'AMG alloy', 8)
for k in range(8): a = k * pi / 4; c = A3(-.055, (R - .042) * math.cos(a), (R - .042) * math.sin(a)); bx(c, (.030, .010, .030), 'AMG alloy', np.array([[1, 0, 0], [0, -math.sin(a), math.cos(a)], [0, math.cos(a), math.sin(a)]]).T, .001)
# --- silver-zinc battery: an eight-sided block with a hole for the transmitter
part('Batteries', ex=G(-.28, 0, -.55)); r0, r1 = .205, .100; xb = -.055
for i in range(8):
    a = i * pi / 4; n = A3(0, math.cos(a), math.sin(a)); u = A3(0, -math.sin(a), math.cos(a)); w = 2 * r0 * math.tan(pi / 8)
    for j in range(3):
        for k in range(2):
            c = A3(xb + (j - 1) * .046, 0, 0) + n * (.128 + k * .050) ; ww = w * (.70 + .28 * k); q = np.stack([X, u, n], 1); bx(c, (.043, ww * .96, .046), 'Grey paint', q, .003); bx(c + X * 0 + n * 0 + u * 0 + A3(0, 0, 0), (.0438, ww * .5, .030), 'Yellow paint' if (i + j) % 2 else 'White paint', q, .001)
            if j == 2: [lt(c + X * .0215 + u * s * ww * .28, X, [(.005, 0), (.005, .004), (.003, .005), (.003, .010), (0, .010)], 'Copper', 14) for s in (-1, 1)]; bx(c + X * .029, (.0014, ww * .5, .008), 'Brass', q, .0003)
for x in (xb - .073, xb + .073 + .008):
    lt((x, 0, 0), X, [(.098, -.002), (.206, -.002), (.206, .002), (.098, .002)], 'AMG alloy', 8, closed=True, up=(0, math.sin(pi / 8), math.cos(pi / 8)))
for i in range(8): a = i * pi / 4 + pi / 8; p = A3(0, .206 * math.cos(a), .206 * math.sin(a)); cy(p + X * (xb - .080), p + X * (xb + .088), .0045, 'Steel', 12); bolt_at([p + X * (xb + .088)], X, .0045, 'Steel')
[wires([A3(xb + .075, .12 * math.cos(a), .12 * math.sin(a)), A3(xb + .10, .10 * math.cos(a + .3), .10 * math.sin(a + .3)), A3(xb + .10, .05 * math.cos(a + .8), .05 * math.sin(a + .8))], .004, 3) for a in (0, 2.1, 4.2)]
# --- D-200 transmitter with its two radio tubes and coils
part('Radio_Transmitter', ex=G(.12, .60, 0)); c = A3(-.055, 0, 0); bx(c, (.150, .100, .105), 'AMG alloy', None, .004); bolt_rect(c + X * .075, ey_, ez_, .088, .092, 4, 4, .0018, 'Steel')
for s in (-1, 1):
    p = c + A3(.076, s * .026, .012); lt(p, X, [(.016, 0), (.016, .006), (.0145, .008), (.0145, .040), (.010, .050), (0, .052)], 'Glass', 28); lt(p, X, [(.018, 0), (.018, .010), (.015, .010)], 'Black anodised', 28); [cy(p + A3(.008, .006 * math.cos(a), .006 * math.sin(a)), p + A3(.038, .006 * math.cos(a), .006 * math.sin(a)), .0009, 'Steel', 6) for a in (0, 2.1, 4.2)]; lt(p + X * .012, X, [(.008, 0), (.008, .022), (0, .022)], 'Steel', 16)
    q = c + A3(.076, s * .030, -.034); cy(q, q + X * .044, .010, 'White paint', 20); a = np.linspace(0, 16 * pi, 260); tb(np.stack([.006 + a / a[-1] * .032, .0116 * np.cos(a), .0116 * np.sin(a)], 1) + q, .0011, 'Copper', 6)
bx(c + A3(.077, 0, .044), (.004, .060, .012), 'White paint'); [lt(c + A3(.076, (k - 1.5) * .015, -.012), X, [(.003, 0), (.003, .008), (0, .009)], 'Red paint' if k % 2 else 'Black anodised', 12) for k in range(4)]; wires([c + A3(.08, .04, -.04), c + A3(.11, .06, -.05), c + A3(.12, .02, -.07)], .004, 4)
# --- fan and thermal switches
part('Thermal_Control', ex=G(.40, -.55, .30)); f = A3(.125, 0, 0); lt(f, X, [(.082, -.018), (.088, -.018), (.088, .018), (.082, .018)], 'AMG alloy', 96, closed=True)
for k in range(6):
    a = k * pi / 3; pts = np.array([[A3((t - .5) * .024 * (1 - .35 * r) + 0, r * .078 * math.cos(a + (t - .5) * .62) , r * .078 * math.sin(a + (t - .5) * .62)) for t in np.linspace(0, 1, 7)] for r in np.linspace(.24, 1, 9)]); grid(pts + f, 'AMG alloy'); grid(pts + f + X * .0012, 'AMG alloy', flip=True)
lt(f, X, [(0, -.030), (.017, -.030), (.017, .012), (.010, .020), (0, .021)], 'Black anodised', 32); [tb([f + A3(-.024, .016 * math.cos(a), .016 * math.sin(a)), f + A3(-.024, .086 * math.cos(a), .086 * math.sin(a))], .0028, 'Steel', 8) for a in np.linspace(0, 2 * pi, 3, endpoint=False)]; [ring(f + X * .020, X, r, .0010, 'Steel', 72, 6) for r in (.03, .045, .06, .075)]; [tb([f + X * .020 + A3(0, .017 * math.cos(a), .017 * math.sin(a)), f + X * .020 + A3(0, .084 * math.cos(a), .084 * math.sin(a))], .0010, 'Steel', 6) for a in np.linspace(0, 2 * pi, 8, endpoint=False)]
for k in range(3): a = k * 2.094 + .5; bx(f + A3(-.004, .108 * math.cos(a), .108 * math.sin(a)), (.030, .034, .022), 'Box black' if k else 'Box alodine', np.array([[1, 0, 0], [0, -math.sin(a), math.cos(a)], [0, math.cos(a), math.sin(a)]]).T, .002); wires([f + A3(-.02, .10 * math.cos(a), .10 * math.sin(a)), f + A3(-.04, .10 * math.cos(a + .4), .10 * math.sin(a + .4)), f + A3(-.05, .08 * math.cos(a + .8), .08 * math.sin(a + .8))], .003, 3)
# --- antennas: two of 2.4 m and two of 2.9 m, insulated mounts with springs
for k, (y, z, L) in enumerate(((1, 1, 2.4), (-1, 1, 2.9), (-1, -1, 2.4), (1, -1, 2.9))):
    part(f'Antenna_{k + 1}', ex=G(.277, z * .251, -y * .251)); q = unit(A3(0, y, z)); d0 = unit(X * .42 + q * .908); p = d0 * (R + .003); d = unit(-X * math.cos(deg(35)) + q * math.sin(deg(35))); s = np.cross(X, q); B = np.stack([s, unit(np.cross(d0, s)), d0], 1)
    slab(circle(.036, 48), p, B[:, 0], B[:, 1], .006, 'AMG alloy', b=.0015); bolt_circle(p + d0 * .003, d0, .029, 8, .0020, 'Steel'); lt(p, d0, [(.022, .003), (.020, .014), (.013, .022), (0, .022)], 'White paint', 40); h = p + d0 * .028; cy(h - s * .016, h + s * .016, .0055, 'Steel', 18); [bx(h + s * t * .012 - d0 * .004, (.004, .020, .020), 'AMG alloy', B, .001) for t in (-1, 1)]
    a = np.linspace(0, 10 * pi, 150); tb(np.stack([(a / a[-1] - .5) * .018, .0085 * np.cos(a), .0085 * np.sin(a)], 1) @ np.stack([s, B[:, 1], d0], 1).T + h, .0011, 'Steel', 6); P = h + d * .004; lt(P, d, [(0, -.004), (.0085, 0), (.0085, .060), (.0062, .066), (.0062, .42), (.0070, .424), (.0070, .440), (.0052, .445), (.0052, 1.10), (.0060, 1.104), (.0060, 1.120), (.0042, 1.125), (.0034, L - .01), (.0050, L - .008), (.0050, L), (0, L + .003)], 'Polished aluminium', 24); lt(P, d, [(.0088, .012), (.0115, .014), (.0115, .032), (.0088, .034)], 'White paint', 24)
save(size_of('sputnik'))
