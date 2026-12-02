import * as THREE from "three";

/**
 * Traces a rounded rectangle centred on the origin onto a path.
 *
 * @param path - Path (or Shape) to draw on.
 * @param width - Rectangle width.
 * @param height - Rectangle height.
 * @param radius - Corner radius (clamped so it never exceeds half the shorter side).
 */
export function traceRoundedRect(
  path: THREE.Path,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  const x = -width / 2;
  const y = -height / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + width - r, y);
  path.absarc(x + width - r, y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x + width, y + height - r);
  path.absarc(x + width - r, y + height - r, r, 0, Math.PI / 2, false);
  path.lineTo(x + r, y + height);
  path.absarc(x + r, y + height - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x, y + r);
  path.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI, false);
}

/**
 * Builds a filled rounded-rectangle shape centred on the origin.
 *
 * @param width - Rectangle width.
 * @param height - Rectangle height.
 * @param radius - Corner radius.
 * @returns A closed shape ready for `ShapeGeometry`.
 */
export function roundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  traceRoundedRect(shape, width, height, radius);
  return shape;
}

/**
 * Builds a rounded-rectangle outline ring (a frame with a hole).
 *
 * @param width - Outer width.
 * @param height - Outer height.
 * @param radius - Outer corner radius.
 * @param thickness - Ring thickness, measured inward.
 * @returns A shape with a rounded hole.
 */
export function roundedRingShape(
  width: number,
  height: number,
  radius: number,
  thickness: number,
): THREE.Shape {
  const shape = roundedRectShape(width, height, radius);
  const hole = new THREE.Path();
  traceRoundedRect(hole, width - 2 * thickness, height - 2 * thickness, Math.max(0.02, radius - thickness));
  shape.holes.push(hole);
  return shape;
}

/**
 * Builds a ">" chevron pointing along +x, used for the exit arrows.
 *
 * @param size - Half-height of the chevron.
 * @returns A closed chevron shape centred near the origin.
 */
export function chevronShape(size: number): THREE.Shape {
  const shape = new THREE.Shape();
  const t = size * 0.38; // arm thickness
  shape.moveTo(-size * 0.4, size);
  shape.lineTo(size * 0.6, 0);
  shape.lineTo(-size * 0.4, -size);
  shape.lineTo(-size * 0.4 - t, -size);
  shape.lineTo(size * 0.6 - t, 0);
  shape.lineTo(-size * 0.4 - t, size);
  shape.closePath();
  return shape;
}

/**
 * Builds a bold arrow pointing along +x (the escape vehicle's roof mark).
 *
 * @param length - Total arrow length.
 * @param headWidth - Full width of the arrow head.
 * @param shaftWidth - Full width of the shaft.
 * @returns A closed arrow shape centred on the origin.
 */
export function arrowShape(length: number, headWidth: number, shaftWidth: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x0 = -length / 2;
  const x1 = length / 2;
  const neck = x1 - headWidth * 0.8;
  shape.moveTo(x0, -shaftWidth / 2);
  shape.lineTo(neck, -shaftWidth / 2);
  shape.lineTo(neck, -headWidth / 2);
  shape.lineTo(x1, 0);
  shape.lineTo(neck, headWidth / 2);
  shape.lineTo(neck, shaftWidth / 2);
  shape.lineTo(x0, shaftWidth / 2);
  shape.closePath();
  return shape;
}

/**
 * Builds a diamond (square rotated 45 degrees), used as a roof mark.
 *
 * @param radius - Distance from the centre to each corner.
 * @returns A closed diamond shape centred on the origin.
 */
export function diamondShape(radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(radius, 0);
  shape.lineTo(0, radius);
  shape.lineTo(-radius, 0);
  shape.lineTo(0, -radius);
  shape.closePath();
  return shape;
}
