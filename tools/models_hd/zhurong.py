"""Zhurong (2021): forward is +X; blue butterfly of four wings, two round heat windows in the deck, active suspension."""
from roverkit import *
SC = 2.6; G = lambda x, y, z: (x * SC, -z * SC, y * SC); Z0, Z1 = .42, .80; X0, X1, YH = -.62, .62, .40; GD = 'Zhurong gold'
part('Rover_Body', ex=G(0, -.27, 0)); warm_box(X0, X1, -YH, YH, Z0, Z1 - .03, 'Aluminium', .014)
for n, c, w in ((ey_, A3(0, YH, .595), 1.24), (-ey_, A3(0, -YH, .595), 1.24), (ex_, A3(X1, 0, .595), .80), (-ex_, A3(X0, 0, .595), .80)): u = np.cross(ez_, n); blanket(flat(c + n * .003, u, ez_, w * .98, .33, 90, 34), GD, .010, .14, buttons=2)
blanket(flat((0, 0, Z0 - .004), ex_, -ey_, 1.22, .78, 60, 50), GD, .010, .14)
[camera(A3(X1 + .03, s * .16, .50), unit(A3(1, 0, -.4)), (.05, .05, .06), .016, .035) for s in (-1, 1)]; [camera(A3(X0 - .03, s * .16, .50), unit(A3(-1, 0, -.4)), (.05, .05, .06), .016, .035) for s in (-1, 1)]; wires([(X1 + .02, -.3, .70), (X1 + .03, 0, .73), (X1 + .02, .3, .69)], .009, 6)
# --- deck with cells round the two windows
part('Deck', ex=G(0, .13, 0)); oct_ = [(-.66, -.30), (-.46, -.47), (.46, -.47), (.66, -.30), (.66, .30), (.46, .47), (-.46, .47), (-.66, .30)]; hx = (-.18, .24); slab(oct_, (0, 0, Z1), ex_, ey_, .026, 'Honeycomb', holes=[circle(.185, 72, x, 0) for x in hx], side=None, b=.002)
from matplotlib.path import Path
def tiles(outline, o, u, v, holes=(), margin=.018, cells='Navy cells', cw=.040, ch=.080):
    q = np.array(outline); P_ = Path(q); (x0, y0), (x1, y1) = q.min(0), q.max(0); n = np.cross(u, v)
    for i in range(int((x1 - x0) / cw) + 1):
        for j in range(int((y1 - y0) / ch) + 1):
            x, y = x0 + i * cw, y0 + j * ch; c4 = np.array([(x - margin, y - margin), (x + cw + margin, y - margin), (x + cw + margin, y + ch + margin), (x - margin, y + ch + margin)])
            if not P_.contains_points(c4).all() or any(math.hypot(x + cw / 2 - a, y + ch / 2 - b_) < r_ + .055 for a, b_, r_ in holes): continue
            grid(np.array([[o + u * x + v * y, o + u * x + v * (y + ch)], [o + u * (x + cw) + v * y, o + u * (x + cw) + v * (y + ch)]]), cells, np.array([[[i * .04, j * .08], [i * .04, j * .08 + .08]], [[i * .04 + .04, j * .08], [i * .04 + .04, j * .08 + .08]]]))
slab([(x * .985, y * .985) for x, y in oct_], (0, 0, Z1 + .0145), ex_, ey_, .003, 'Gold anodised', holes=[circle(.19, 72, x, 0) for x in hx], b=.0005); tiles(oct_, A3(0, 0, Z1 + .0172), ex_, ey_, [(x, 0, .19) for x in hx] + [(.56, .0, .10), (.46, .33, .06), (.46, -.33, .06), (-.58, 0, .09)]); bolt_at([(x * .965, y * .965, Z1 + .016) for x, y in oct_] + [((oct_[k][0] + oct_[(k + 1) % 8][0]) / 2 * .97, (oct_[k][1] + oct_[(k + 1) % 8][1]) / 2 * .97, Z1 + .016) for k in range(8)], ez_, .003)
for x in hx: bolt_circle((x, 0, Z1 + .016), ez_, .197, 24, .0022)
part('Heat_Windows', ex=G(0, .27, 0))
for x in hx: lt((x, 0, Z1 + .010), ez_, [(.160, 0), (.186, 0), (.186, .010), (.178, .016), (.160, .016)], 'Aluminium', 96, closed=True); lt((x, 0, Z1 + .016), ez_, [(.165, 0), (.165, .003), (0, .007)], 'Glass', 80); [bx((x, 0, Z1 + .010) , (.31, .004, .006), 'Black anodised', rotz(a), .0006) for a in (0, pi / 3, 2 * pi / 3)]
part('Heat_Store', ex=G(0, .02, 0))
for x in hx:
    lt((x, 0, Z1 - .185), ez_, [(0, 0), (.160, 0), (.165, .005), (.165, .150), (.158, .158), (.150, .158), (.150, .012), (0, .012)], 'Aluminium', 88); [lt((x, 0, Z1 - .17 + k * .020), ez_, [(.165, 0), (.172, .001), (.172, .004), (.165, .005)], 'Aluminium', 88) for k in range(7)]
    copies(('pcm',), lambda: lt((0, 0, 0), ez_, [(0, 0), (.0150, 0), (.0150, .120), (.0135, .124), (0, .124)], 'Blue paint', 18), [(np.eye(3), A3(x + i * .034 + (j % 2) * .017, j * .0295, Z1 - .172)) for i in range(-5, 5) for j in range(-5, 6) if math.hypot(i * .034 + (j % 2) * .017, j * .0295) < .132]); bx((x, .19, Z1 - .11), (.10, .05, .07), 'Box grey')
# --- wings: four panels, gold rims
def wingz(nm, o, d, L, w0, w1, e, tilt=deg(4)):
    part('Solar_Wings', nm, e); d = unit(d); dd = unit(d * math.cos(tilt) - ez_ * math.sin(tilt)); t = np.cross(ez_, d); n = np.cross(dd, t); q = np.asarray(o, float); out = [(.0, -w0 / 2), (L * .30, -w1 / 2)] + [(L * (.30 + .70 * math.sin(a)), -w1 / 2 * math.cos(a)) for a in np.linspace(.25, pi / 2, 7)] + [(L * (.30 + .70 * math.sin(a)), w1 / 2 * math.cos(a)) for a in np.linspace(pi / 2, .25, 7)[1:]] + [(L * .30, w1 / 2), (0, w0 / 2)]
    slab(out, q, dd, t, .020, 'Honeycomb', side='Gold anodised', back='CFRP', b=.002); slab([(x * .975 + L * .012, y * .965) for x, y in out], q + n * .0112, dd, t, .003, 'Gold anodised', b=.0005); tiles(out, q + n * .0138, dd, t, margin=.022); m = len(out)
    [bolt_at([q + dd * (x * .955 + L * .02) + t * y * .945 + n * .012], n, .0026) for x, y in out]; [hinge(q + t * s * w0 * .34 - dd * .012, t, -ez_, .10) for s in (-1, 1)]; motor(q - dd * .02 - n * .035 - t * .07, t, .028, .14); [bx(q + dd * x + t * y * w1 + n * .016, (.045, .032, .006), 'Kapton tape', np.stack([dd, t, n], 1), .001) for x, y in ((L * .35, .28), (L * .62, -.22), (L * .7, .15))]
    [bx(q + dd * L * .5 + t * y * w1 - n * .016, (L * .72, .014, .012), 'CFRP', np.stack([dd, t, n], 1), .002) for y in (-.25, .0, .25)]; wires([q + dd * .05 - n * .02, q + dd * L * .4 - n * .024 + t * .08, q + dd * L * .7 - n * .02], .006, 4)
for s, nm in ((1, 'Left'), (-1, 'Right')): wingz(f'Solar_Wing_Front_{nm}', (.13, s * .485, Z1), (0, s, 0), .74, .78, 1.12, G(.04, .13, -s * .32)); wingz(f'Solar_Wing_Rear_{nm}', (-.575, s * .385, Z1), (-.78, s * .63, 0), 1.02, .30, .74, G(-.26, .13, -s * .22))
# --- mast, cameras
part('Mast', ex=G(.1, .16, 0)); m = A3(.555, 0, Z1 + .016); lt(m, ez_, [(0, 0), (.075, 0), (.075, .012), (.05, .02), (.05, .07), (0, .07)], 'Rover white', 44); bolt_circle(m + ez_ * .012, ez_, .064, 10, .0026); joint(m + ez_ * .10, ey_, .046, .12, 'Rover white'); limb(m + ez_ * .13, m + ez_ * .72, .030, 'Rover white', 3); motor(m + ez_ * .70, ez_, .042, .10, 'Rover white'); joint(m + ez_ * .84, ey_, .040, .11, 'Rover white'); arm_cable([m + A3(-.04, .03, .05), m + A3(-.045, .03, .4), m + A3(-.05, .03, .78)], .008, 'White paint'); bx(m + A3(-.05, 0, .45), (.05, .06, .09), 'Box white', None, .003); limb(m + A3(-.10, .06, .01), m + A3(-.02, .02, .30), .010, 'Titanium', 0); limb(m + A3(-.10, -.06, .01), m + A3(-.02, -.02, .30), .010, 'Titanium', 0)
part('Navigation_Cameras', ex=G(.12, .30, 0)); h = m + A3(.03, 0, .96); bx(h, (.17, .40, .12), 'Rover white', None, .010); bolt_rect(h + ez_ * .06, ex_, ey_, .14, .36, 4, 7, .0024)
for s in (-1, 1): lt(h + A3(.085, s * .145, 0), ex_, [(.040, 0), (.040, .045), (.034, .048), (.031, .015), (0, .015)], 'Black anodised', 44); lt(h + A3(.101, s * .145, 0), ex_, [(.030, 0), (0, .007)], 'Blue glass', 36)
bx(h + A3(.090, 0, 0), (.02, .10, .08), 'Red paint', None, .003); lt(h + A3(.10, 0, .0), ex_, [(.028, 0), (.028, .025), (.022, .027), (.020, .008), (0, .008)], 'Black anodised', 36); lt(h + A3(.108, 0, 0), ex_, [(.019, 0), (0, .005)], 'Amber glass', 28); [bx(h + A3(-.09, (k - 4) * .040, 0), (.012, .004, .10), 'Aluminium', None, .0008) for k in range(9)]
part('High_Gain_Antenna', ex=G(-.24, .17, 0)); q = A3(-.585, 0, Z1 + .016); motor(q, ez_, .046, .11, 'Rover white'); joint(q + ez_ * .13, ey_, .038, .12, 'Rover white'); e = unit(A3(-.62, 0, .78)); limb(q + ez_ * .13 + e * .03, q + ez_ * .13 + e * .30, .020, 'Rover white', 1); dish(q + ez_ * .13 + e * .36, e, .42, .36, 'White paint', 'White paint', 8, 'cassegrain'); arm_cable([q + A3(.04, .04, .03), q + A3(.05, .05, .13), q + ez_ * .13 + e * .2 + A3(.02, .03, .02)], .006, 'Copper')
part('Deck_Instruments', ex=G(.26, .1, 0)); q = A3(.48, -.36, Z1 + .016); lt(q, ez_, [(0, 0), (.075, 0), (.075, .014), (.060, .02), (.060, .23), (.052, .24), (0, .24)], 'Orange paint', 56); [lt(q + ez_ * (.04 + k * .05), ez_, [(.0602, 0), (.0612, .002), (.0612, .022), (.0602, .024)], 'White paint', 56) for k in range(4)]; bolt_circle(q + ez_ * .014, ez_, .067, 10, .0024)
q = A3(.50, .36, Z1 + .016); lt(q, ez_, [(0, 0), (.045, 0), (.045, .01), (.016, .02), (.016, .13), (.034, .14), (.040, .19), (.028, .22), (0, .225)], 'White paint', 44); [cy(q + A3(.0, 0, .17) + polar(.038, a), q + A3(0, 0, .17) + polar(.075, a), .003, 'Steel', 8) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]; lt((X1 + .05, -.18, .66), ex_, [(0, 0), (.03, 0), (.03, .03), (.024, .03), (.022, .01), (0, .01)], 'Black anodised', 32)
part('MarSCoDe', ex=G(.3, -.05, -.08)); c = A3(X1 + .10, .20, .67); bx(c, (.16, .20, .18), 'Rover white', None, .010); bx(c + A3(.081, .0, .02), (.004, .09, .06), 'Red paint', None, .001); d = unit(A3(1, .0, .12)); lt(c + A3(.06, 0, .12), d, [(0, -.07), (.045, -.07), (.045, .06), (.050, .064), (.050, .09), (.042, .09), (.040, .02), (0, .02)], 'Black anodised', 48); lt(c + A3(.06, 0, .12) + d * .025, d, [(.039, 0), (0, .006)], 'Blue glass', 40); joint(c + A3(-.02, 0, .12), ey_, .040, .13, 'Rover white'); bolt_rect(c + ez_ * .09, ex_, ey_, .13, .17, 3, 4, .0024); wires([c + A3(-.06, .08, .09), c + A3(-.11, .1, .12), A3(X1 - .02, .28, Z1 + .02)], .007, 5)
part('Radar_Antennas', ex=G(.3, -.1, 0))
for s in (-1, 1):
    q = A3(X1 + .03, s * .33, .60); d = unit(A3(1, 0, -.03)); lt(q - d * .03, d, [(0, 0), (.026, 0), (.026, .05), (.014, .06), (.014, .12), (0, .12)], 'Aluminium', 28)
    for k in range(9): cy(q + d * (.08 + k * .10), q + d * (.18 + k * .10), .0075 - k * .0004, 'Orange paint' if k % 2 else 'White paint', 16)
    sph(q + d * .98, .008, 'Aluminium', 16)
# --- inside
part('Computers', ex=G(.17, .02, -.15)); computer((.43, .22, Z0 + .16), (.26, .22, .20), rotz(pi)); ebox((.43, -.02, Z0 + .13), (.24, .16, .14), 'Box white', None, 3, fins=True)
part('Batteries', ex=G(-.12, .02, .17)); battery((-.45, -.20, Z0 + .13), (.28, .24, .16), None, 7, 6); part('Batteries', 'Power_Unit', G(-.14, .02, -.12)); power_unit((-.45, .20, Z0 + .13), (.26, .20, .16), rotz(pi))
# --- active suspension and wheels
R, W = .15, .20; YW = .60; XS = (.60, .0, -.60); AL = 'Rover white'
for s, nm in ((1, 'Left'), (-1, 'Right')):
    part('Suspension', f'Suspension_{nm}', G(0, -.17, -s * .10)); P = A3(.10, s * .47, .60); joint(P, ey_, .060, .10, AL); K = A3(-.18, s * .48, .57); limb(P, K, .028, AL, 1); joint(K, ey_, .050, .09, AL); motor(P + ey_ * s * .05, ey_ * s, .040, .07, AL); fr = A3(XS[0], s * .48, .46); limb(P + A3(.03, 0, 0), fr + ez_ * .03, .026, AL, 2); B_ = A3(-.30, s * .48, .47); limb(K, B_, .024, AL, 0); joint(B_, ey_, .044, .08, AL); mm, rr = A3(XS[1], s * .48, .43), A3(XS[2], s * .48, .43); limb(B_, mm, .022, AL, 0); limb(B_, rr, .022, AL, 0)
    for x in XS: q = A3(x, s * .48, .38); motor(q, ez_, .036, .11, AL); joint(q, ez_, .040, .04, 'Aluminium'); tb([q - ez_ * .02, q - ez_ * .12, A3(x, s * .485, R)], .020, AL, 16, 5)
    arm_cable([P + ez_ * .065, (P + fr) / 2 + ez_ * .04, fr + ez_ * .04], .006, 'White paint'); arm_cable([K + ez_ * .055, B_ + ez_ * .05, rr + ez_ * .05], .006, 'White paint')
    for x, wn in zip(XS, ('Front', 'Middle', 'Rear')): part('Wheels', f'Wheel_{wn}_{nm}', G({'Front': .08, 'Middle': 0, 'Rear': -.08}[wn], -.24, -s * .20)); placed(lambda: rover_wheel('zhu', R, W), (x, s * YW, R), (0, s, 0), ez_)
save(size_of('zhurong'))
