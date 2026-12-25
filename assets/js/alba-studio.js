/* AlbaSpace: surroundings that the maximum-detail spacecraft mirror themselves in: a dark hall with a few big lamps
 * (long light boxes, a warm "sun", a blue "Earth" from below). Contrast makes foil, glass and telescope mirrors look real. */
import * as THREE from '../vendor/three/three.module.min.js';
export function studioScene() {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const lamp = (x, y, z, sx, sy, sz, color, power) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(power)})); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.lookAt(0, 0, 0); s.add(m); return m; };
  // graded walls: dark floor, lighter upper half
  const dome = new THREE.SphereGeometry(20, 48, 32), c = new Float32Array(dome.attributes.position.count * 3);
  for (let i = 0; i < c.length / 3; i++) {
    const y = dome.attributes.position.getY(i) / 20, x = dome.attributes.position.getX(i) / 20, up = Math.max(0, y), dn = Math.max(0, -y), k = .16 + .34 * up + .10 * Math.max(0, x);
    c[i * 3] = k * (1 - .1 * dn); c[i * 3 + 1] = k * 1.01; c[i * 3 + 2] = k * (1.06 + .5 * dn);
  }
  dome.setAttribute('color', new THREE.BufferAttribute(c, 3));
  s.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));
  lamp(7, 11, 9, 6, 6, .1, 0xfff1dc, 8);             // key
  lamp(-12, 5, 6, 3.2, 11, .1, 0xe4eeff, 6);          // tall light boxes
  lamp(13, 1, -5, 2.4, 12, .1, 0xffffff, 6);
  lamp(-5, 6, -13, 9, 2.6, .1, 0xdfeaff, 6);
  lamp(0, 14, -3, 10, 2, .1, 0xffffff, 5);
  lamp(3, -13, 3, 14, 9, .1, 0x6c93bf, .55);           // the Earth from below
  lamp(-3, -1, 14, 1.2, 7, .1, 0xffffff, 3);
  return s;
}
