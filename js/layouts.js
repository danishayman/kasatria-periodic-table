// Target positions/rotations for each arrangement. Each builder returns an array of
// THREE.Object3D (one per tile) that the main scene tweens towards.
import * as THREE from 'three';

export const TABLE_COLS = 20;   // 20 x 10
export const TABLE_ROWS = 10;
export const GRID = { x: 5, y: 4, z: 10 }; // 5 x 4 x 10

const TILE_W = 140; // tile width + gap
const TILE_H = 180; // tile height + gap

export function tableLayout(count) {
  const targets = [];
  const offsetX = ((TABLE_COLS - 1) * TILE_W) / 2;
  const offsetY = ((TABLE_ROWS - 1) * TILE_H) / 2;
  for (let i = 0; i < count; i++) {
    const col = i % TABLE_COLS;
    const row = Math.floor(i / TABLE_COLS);
    const o = new THREE.Object3D();
    o.position.set(col * TILE_W - offsetX, -row * TILE_H + offsetY, 0);
    targets.push(o);
  }
  return targets;
}

export function sphereLayout(count, radius = 900) {
  const targets = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const phi = Math.acos(-1 + (2 * i) / count);
    const theta = Math.sqrt(count * Math.PI) * phi;
    const o = new THREE.Object3D();
    o.position.setFromSphericalCoords(radius, phi, theta);
    v.copy(o.position).multiplyScalar(2);
    o.lookAt(v);
    targets.push(o);
  }
  return targets;
}

/** Two intertwined strands, 180° apart; consecutive items alternate strands. */
export function doubleHelixLayout(count, radius = 900) {
  const targets = [];
  const v = new THREE.Vector3();
  const perStrand = Math.ceil(count / 2);
  const step = 0.35;   // radians between tiles on a strand
  const rise = 16;     // vertical distance between tiles on a strand
  const offsetY = ((perStrand - 1) * rise) / 2;
  for (let i = 0; i < count; i++) {
    const strand = i % 2;
    const k = Math.floor(i / 2);
    const theta = k * step + strand * Math.PI;
    const y = -k * rise + offsetY;
    const o = new THREE.Object3D();
    o.position.setFromCylindricalCoords(radius, theta, y);
    v.set(o.position.x * 2, o.position.y, o.position.z * 2);
    o.lookAt(v);
    targets.push(o);
  }
  return targets;
}

/** 5 columns x 4 rows per layer, 10 layers receding away from the camera. */
export function gridLayout(count, spacing = { x: 400, y: 400, z: 500 }, frontZ = 1000) {
  const targets = [];
  const perLayer = GRID.x * GRID.y;
  const offsetX = ((GRID.x - 1) * spacing.x) / 2;
  const offsetY = ((GRID.y - 1) * spacing.y) / 2;
  for (let i = 0; i < count; i++) {
    const x = i % GRID.x;
    const y = Math.floor(i / GRID.x) % GRID.y;
    const z = Math.floor(i / perLayer);
    const o = new THREE.Object3D();
    o.position.set(x * spacing.x - offsetX, -y * spacing.y + offsetY, frontZ - z * spacing.z);
    targets.push(o);
  }
  return targets;
}

export function buildLayouts(count) {
  return {
    table: tableLayout(count),
    sphere: sphereLayout(count),
    helix: doubleHelixLayout(count),
    grid: gridLayout(count),
  };
}
