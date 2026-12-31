// Swimming, made from the bones up: a front crawl when moving, treading water when still, and the pull-up onto a jetty.
import { Pose, turn, B } from './body.js';
import { lerp, sat } from '../util.js';
const P = new Pose(), Q4 = Math.PI / 4, Z = 1 / Math.SQRT2;
const reset = () => { P.q.fill(0); for (let i = 3; i < 120; i += 4) P.q[i] = 1; };
// bend an elbow by a, towards the front of the body
const elbow = (i, s, a) => turn(P, i, -Z * a, -s * Z * a, 0);
// ph: stroke, one turn for both arms; k: 0 treading water, 1 swimming flat out; t: seconds; y: water level above the feet
export function swimPose(ph, k, t, y) {
  reset(); const f = sat(k), a = ph * Math.PI * 2, roll = Math.sin(a) * .34 * f, S = Math.sin, C = Math.cos;
  turn(P, B.pelvis, lerp(.2, 1.36, f), roll * .7, 0); P.p[0] = 0; P.p[1] = y + lerp(-.63 + S(t * 2.1) * .035, -.17 + S(a * 2) * .02, f); P.p[2] = lerp(-.05, -.25, f);
  turn(P, B.spine1, lerp(-.06, -.14, f), roll * .3, 0); turn(P, B.chest, -.1 * f, 0, 0); turn(P, B.neck, lerp(-.05, -.5, f), 0, 0); turn(P, B.head, lerp(-.1, -.42, f), roll * -1.2, 0);
  for (const s of [1, -1]) {
    const q = a + (s > 0 ? 0 : Math.PI), arm = s > 0 ? B.lArm : B.rArm, fore = s > 0 ? B.lFore : B.rFore, hand = s > 0 ? B.lHand : B.rHand;
    // crawl: overhead, down through the water, past the hip and over the top again
    const th = ((q / (Math.PI * 2)) % 1 + 1) % 1 * Math.PI * 2 - Math.PI, over = th > 0 ? S(th) : 0, pull = th < 0 ? S(-th) : 0;
    turn(P, arm, lerp(-.5 + S(t * 2.6 + s) * .28, th, f), lerp(s * .5 * C(t * 2.6), 0, f), lerp(s * .28, s * (-Q4 + .12 + over * .55), f)); elbow(fore, s, lerp(.55 + .2 * S(t * 2.6), over * 1.25 + pull * .55, f)); turn(P, hand, 0, 0, 0);
    // legs: a flutter kick, or slow circles that keep him afloat
    const g = q * 3, th2 = s > 0 ? B.lThigh : B.rThigh, ca = s > 0 ? B.lCalf : B.rCalf, fo = s > 0 ? B.lFoot : B.rFoot, w = t * 3.2 + (s > 0 ? 0 : Math.PI);
    turn(P, th2, lerp(-.55 + S(w) * .3, S(g) * .26, f), 0, lerp(s * .16, s * .04, f)); turn(P, ca, lerp(.95 + C(w) * .35, .2 + .22 * C(g), f), 0, 0); turn(P, fo, lerp(.35, .85, f), 0, 0);
  } return P;
}
// pulling oneself up: k from 0 (hands on the edge) to 1 (standing)
export function climbPose(k) {
  reset(); const u = sat(k * 1.6), v = sat((k - .45) / .55); turn(P, B.pelvis, lerp(.1, .75, u) * (1 - v), 0, 0); P.p[0] = 0; P.p[1] = lerp(.895, .62, Math.sin(Math.PI * sat(k))); P.p[2] = lerp(-.3, 0, v); turn(P, B.neck, -.35 * (1 - v), 0, 0);
  for (const s of [1, -1]) { const L = s > 0, up = lerp(-2.7, -.5, u) * (1 - v); turn(P, L ? B.lArm : B.rArm, up, 0, -s * Q4 * (1 - v * .3)); elbow(L ? B.lFore : B.rFore, s, Math.sin(Math.PI * u) * 1.3); const kn = L ? sat(k * 2) * (1 - v) : sat(k * 1.5 - .3) * (1 - v); turn(P, L ? B.lThigh : B.rThigh, -1.7 * kn, 0, 0); turn(P, L ? B.lCalf : B.rCalf, 1.9 * kn, 0, 0); } return P;
}

// asleep on the back, head towards the wall
export function liePose(t) { reset(); turn(P, B.pelvis, -Math.PI / 2, 0, 0); P.p[0] = 0; P.p[1] = .15; P.p[2] = -.12; turn(P, B.chest, Math.sin(t * 1.3) * .02, 0, 0); turn(P, B.head, .16, .22, 0); for (const s of [1, -1]) { const L = s > 0; turn(P, L ? B.lArm : B.rArm, L ? -.12 : -.55, 0, -s * (Q4 - .16)); if (!L) elbow(B.rFore, s, 1.25); turn(P, L ? B.lThigh : B.rThigh, L ? -.05 : -.2, 0, s * .06); turn(P, L ? B.lCalf : B.rCalf, L ? .06 : .3, 0, 0); turn(P, L ? B.lFoot : B.rFoot, .35, 0, 0); } turn(P, B.lids, .52, 0, 0); return P; }
// the pop gun held out at arm's length. up: how far above the level it points; kick: the jolt of the last shot
export function aimPose(up, kick) { reset(); turn(P, B.rClav, 0, 0, 0); turn(P, B.rArm, -Math.PI / 2 - up - kick * .16, 0, Q4 - .1); elbow(B.rFore, -1, .06 + kick * .45); return P; }
