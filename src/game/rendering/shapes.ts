import * as THREE from "three";
import { rockOutline } from "./palette";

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

/**
 * Builds an irregular boulder outline: a rounded many-sided blob whose corners sit at slightly
 * different distances, so no two neighbouring rocks look stamped from one mould.
 *
 * @param variant - Which of the three outlines to use (wraps around).
 * @param radius - Largest distance from the centre to a corner.
 * @returns A closed shape centred on the origin.
 */
export function rockShape(variant: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  rockOutline(variant, radius).forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  return shape;
}

/**
 * Builds a jagged crack running along +x, used for a smashed windscreen.
 *
 * @param length - Total length of the crack.
 * @param thickness - Width of the crack line.
 * @returns A closed zigzag ribbon centred on the origin.
 */
export function crackShape(length: number, thickness: number): THREE.Shape {
  const shape = new THREE.Shape();
  const steps = 5;
  const step = length / steps;
  const x0 = -length / 2;
  // Up-and-down offsets make the zigzag; the ribbon is drawn out along the top, then back along the bottom.
  const zig = [0.07, -0.08, 0.09, -0.06, 0.05, -0.04];
  shape.moveTo(x0, (zig[0] as number) + thickness / 2);
  for (let i = 1; i <= steps; i++) shape.lineTo(x0 + i * step, (zig[i] as number) + thickness / 2);
  for (let i = steps; i >= 0; i--) shape.lineTo(x0 + i * step, (zig[i] as number) - thickness / 2);
  shape.closePath();
  return shape;
}

/**
 * Builds an upright triangle (a hazard-warning sign).
 *
 * @param size - Distance from the centre to each corner.
 * @returns A closed triangle shape centred on the origin.
 */
export function triangleShape(size: number): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, size);
  shape.lineTo(size * 0.9, -size * 0.6);
  shape.lineTo(-size * 0.9, -size * 0.6);
  shape.closePath();
  return shape;
}
