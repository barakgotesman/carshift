import * as THREE from "three";
import type { Orientation, VehicleKind, VehicleLength } from "../engine";
import { roundedRectShape, roundedRingShape } from "./shapes";

/** Colours for ordinary vehicles (the amber escape vehicle is deliberately not in here). */
export const VEHICLE_PALETTE = [
  "#3b82f6",
  "#10b981",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
  "#6366f1",
  "#14b8a6",
  "#f43f5e",
  "#64748b",
] as const;

/** Colour of the escape vehicle: prominent, plus a stripe so colour is not the only cue. */
export const ESCAPE_COLOR = "#f59e0b";

/** What the factory needs to know to draw one vehicle (all from level data). */
export interface VehicleVisualSpec {
  kind: VehicleKind;
  length: VehicleLength;
  orientation: Orientation;
  /** Hex colour; falls back to the palette when missing or malformed. */
  color?: string;
  /** Index used to pick a palette colour deterministically. */
  index: number;
  /** +1: front points right/down; -1: front points left/up. */
  facing: 1 | -1;
}

/** Meshes making up one vehicle. */
export interface VehicleMesh {
  /** Positioned by the renderer at the vehicle's centre. */
  root: THREE.Group;
  /** Rotated to the vehicle's axis; scaled for select/hint emphasis. */
  pivot: THREE.Group;
  /** Selection outline, hidden until the vehicle is selected. */
  ring: THREE.Mesh;
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
/** Visual width of a vehicle across its lane, in cells. */
const BODY_WIDTH = 0.74;

/**
 * Builds simple, flat, top-down vehicle visuals from rounded rectangles.
 *
 * Geometries and materials are cached and released together by
 * {@link VehicleMeshFactory.dispose}, so unmounting a board leaks nothing.
 * Vehicles are authored facing +x, then rotated by the pivot.
 */
export class VehicleMeshFactory {
  private readonly geometries = new Map<string, THREE.BufferGeometry>();
  private readonly materials = new Map<string, THREE.MeshBasicMaterial>();

  /**
   * Chooses the final body colour for a vehicle.
   *
   * @param spec - Vehicle visual spec.
   * @returns A `#rrggbb` colour string.
   */
  static resolveColor(spec: Pick<VehicleVisualSpec, "kind" | "color" | "index">): string {
    if (spec.kind === "escape") return ESCAPE_COLOR;
    if (spec.color && HEX_COLOR.test(spec.color)) return spec.color;
    return VEHICLE_PALETTE[spec.index % VEHICLE_PALETTE.length] ?? VEHICLE_PALETTE[0];
  }

  /**
   * Creates the meshes for one vehicle.
   *
   * @param spec - Visual description of the vehicle.
   * @returns Root group, pivot group and selection ring.
   */
  create(spec: VehicleVisualSpec): VehicleMesh {
    const base = new THREE.Color(VehicleMeshFactory.resolveColor(spec));
    const bodyLength = spec.length - 0.14;
    const root = new THREE.Group();
    const pivot = new THREE.Group();
    root.add(pivot);

    // Soft drop shadow lives on the root (not the pivot) so it always falls
    // down-right in screen space, whatever the vehicle's orientation.
    const horizontal = spec.orientation === "horizontal";
    const shadow = this.rect(
      horizontal ? bodyLength + 0.06 : BODY_WIDTH + 0.06,
      horizontal ? BODY_WIDTH + 0.06 : bodyLength + 0.06,
      0.22,
      "#000000",
      0.28,
    );
    shadow.position.set(0.04, -0.05, 0);
    root.add(shadow);

    // Dark outline keeps the silhouette crisp against the board and other cars.
    pivot.add(this.rect(bodyLength + 0.07, BODY_WIDTH + 0.07, 0.24, "#0b1220", 1, 0.01));

    if (spec.length === 3) this.addTruck(pivot, bodyLength, base);
    else this.addCar(pivot, bodyLength, base, spec.kind === "escape");

    // Headlights (front, +x) and tail lights (rear).
    for (const side of [-1, 1]) {
      pivot.add(this.rect(0.07, 0.14, 0.03, "#fef9c3", 1, 0.07, bodyLength / 2 - 0.07, side * 0.23));
      pivot.add(this.rect(0.06, 0.14, 0.03, "#ef4444", 1, 0.07, -bodyLength / 2 + 0.06, side * 0.23));
    }

    // Rotate the +x-facing model to the vehicle's axis and facing.
    pivot.rotation.z = horizontal
      ? spec.facing === 1
        ? 0
        : Math.PI
      : spec.facing === 1
        ? -Math.PI / 2
        : Math.PI / 2;

    const ringWidth = horizontal ? spec.length - 0.02 : 1.02;
    const ringHeight = horizontal ? 1.02 : spec.length - 0.02;
    const ring = new THREE.Mesh(
      this.geometry(`ring:${ringWidth}:${ringHeight}`, () =>
        roundedRingShape(ringWidth, ringHeight, 0.3, 0.07),
      ),
      this.material("#ffffff", 1),
    );
    ring.position.z = 0.1;
    ring.renderOrder = 100;
    ring.visible = false;
    root.add(ring);
    this.liftRenderOrder(root, 200);

    return { root, pivot, ring };
  }

  /**
   * Builds a translucent "ghost" used to show a hint destination.
   *
   * @param orientation - Vehicle orientation.
   * @param length - Vehicle length in cells.
   * @returns A group centred on the origin (position it at the destination).
   */
  createGhost(orientation: Orientation, length: VehicleLength): THREE.Group {
    const horizontal = orientation === "horizontal";
    const w = horizontal ? length - 0.1 : 0.9;
    const h = horizontal ? 0.9 : length - 0.1;
    const group = new THREE.Group();
    group.add(this.rect(w, h, 0.26, "#fde68a", 0.28));
    const ring = new THREE.Mesh(
      this.geometry(`ghost:${w}:${h}`, () => roundedRingShape(w, h, 0.26, 0.06)),
      this.material("#fde68a", 0.95),
    );
    ring.position.z = 0.01;
    ring.renderOrder = 10;
    group.add(ring);
    // Ghost sits above the board but below real vehicles.
    this.liftRenderOrder(group, 150);
    return group;
  }

  /**
   * Creates a flat rounded rectangle mesh using cached geometry/material.
   *
   * @param width - Width in cells.
   * @param height - Height in cells.
   * @param radius - Corner radius.
   * @param color - Fill colour.
   * @param opacity - Fill opacity.
   * @param z - Local depth (draw order within a vehicle).
   * @param x - Local x offset.
   * @param y - Local y offset.
   * @returns The positioned mesh.
   */
  rect(
    width: number,
    height: number,
    radius: number,
    color: string | THREE.Color,
    opacity = 1,
    z = 0,
    x = 0,
    y = 0,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      this.geometry(`rect:${width}:${height}:${radius}`, () => roundedRectShape(width, height, radius)),
      this.material(color, opacity),
    );
    mesh.position.set(x, y, z);
    // Depth writes are off, so Three.js would otherwise sort opaque meshes by
    // material id. An explicit order derived from z keeps layering deterministic.
    mesh.renderOrder = Math.round(z * 1000);
    return mesh;
  }

  /**
   * Returns a cached flat polygon mesh (used for chevrons).
   *
   * @param key - Cache key for the shape.
   * @param build - Shape factory called on a cache miss.
   * @param color - Fill colour.
   * @param opacity - Fill opacity.
   * @returns The mesh.
   */
  shape(key: string, build: () => THREE.Shape, color: string, opacity = 1): THREE.Mesh {
    const mesh = new THREE.Mesh(this.geometry(key, build), this.material(color, opacity));
    mesh.renderOrder = 50;
    return mesh;
  }

  /**
   * Raises the draw order of every mesh in a group, keeping their relative order.
   *
   * @param group - Group whose meshes are adjusted.
   * @param amount - Value added to each mesh's `renderOrder`.
   */
  private liftRenderOrder(group: THREE.Group, amount: number): void {
    group.traverse((object) => {
      if (object instanceof THREE.Mesh) object.renderOrder += amount;
    });
  }

  /** Releases every cached geometry and material. */
  dispose(): void {
    for (const geometry of this.geometries.values()) geometry.dispose();
    for (const material of this.materials.values()) material.dispose();
    this.geometries.clear();
    this.materials.clear();
  }

  /**
   * Returns a cached shape geometry, creating it on first use.
   *
   * @param key - Cache key describing the shape.
   * @param build - Shape factory called on a cache miss.
   * @returns The shared geometry.
   */
  private geometry(key: string, build: () => THREE.Shape): THREE.BufferGeometry {
    let geometry = this.geometries.get(key);
    if (!geometry) {
      geometry = new THREE.ShapeGeometry(build(), 10);
      this.geometries.set(key, geometry);
    }
    return geometry;
  }

  /**
   * Returns a cached flat (unlit) material.
   *
   * @param color - Colour value.
   * @param opacity - Opacity; below 1 makes the material transparent.
   * @returns The shared material.
   */
  private material(color: string | THREE.Color, opacity: number): THREE.MeshBasicMaterial {
    const hex = typeof color === "string" ? color : `#${color.getHexString()}`;
    const key = `${hex}|${opacity}`;
    let material = this.materials.get(key);
    if (!material) {
      material = new THREE.MeshBasicMaterial({
        color: new THREE.Color(hex),
        transparent: opacity < 1,
        opacity,
        // Flat 2D layering is controlled by z offsets, so depth writes only cause artefacts.
        depthWrite: false,
      });
      this.materials.set(key, material);
    }
    return material;
  }

  /**
   * Adds the body of a 2-cell car: body, glass, roof, and (for the escape
   * vehicle) twin racing stripes.
   *
   * @param pivot - Group to add to.
   * @param bodyLength - Body length in cells.
   * @param base - Body colour.
   * @param escape - Whether to add the escape stripes.
   */
  private addCar(pivot: THREE.Group, bodyLength: number, base: THREE.Color, escape: boolean): void {
    pivot.add(this.rect(bodyLength, BODY_WIDTH, 0.2, base, 1, 0.02));
    // A pale strip along the top edge fakes a gentle highlight (no real lighting needed).
    pivot.add(this.rect(bodyLength - 0.3, 0.1, 0.05, "#ffffff", 0.2, 0.03, 0, BODY_WIDTH / 2 - 0.12));
    const roofW = 0.5;
    const roofX = -0.08;
    pivot.add(this.rect(roofW + 0.3, 0.56, 0.1, "#0f172a", 0.9, 0.04, roofX));
    pivot.add(this.rect(roofW, 0.5, 0.08, base.clone().multiplyScalar(0.8), 1, 0.05, roofX));
    if (escape) {
      // Stripes are a shape cue, so the escape car never relies on colour alone.
      for (const side of [-1, 1]) {
        pivot.add(this.rect(bodyLength - 0.24, 0.07, 0.02, "#ffffff", 0.95, 0.06, 0, side * 0.1));
      }
    }
  }

  /**
   * Adds the body of a 3-cell truck: cab at the front, cargo box behind.
   *
   * @param pivot - Group to add to.
   * @param bodyLength - Body length in cells.
   * @param base - Cab colour.
   */
  private addTruck(pivot: THREE.Group, bodyLength: number, base: THREE.Color): void {
    const cabLength = 0.78;
    const gap = 0.05;
    const cargoLength = bodyLength - cabLength - gap;
    const cargoX = -bodyLength / 2 + cargoLength / 2;
    const cabX = bodyLength / 2 - cabLength / 2;
    pivot.add(this.rect(cargoLength, BODY_WIDTH - 0.04, 0.12, base.clone().multiplyScalar(1.15), 1, 0.02, cargoX));
    // Cargo ribs read as a loaded box from above.
    for (const offset of [-0.4, 0, 0.4]) {
      pivot.add(this.rect(0.04, BODY_WIDTH - 0.2, 0.01, "#000000", 0.18, 0.03, cargoX + offset));
    }
    pivot.add(this.rect(cabLength, BODY_WIDTH, 0.2, base, 1, 0.02, cabX));
    pivot.add(this.rect(0.3, 0.56, 0.08, "#0f172a", 0.9, 0.04, cabX + 0.14));
    pivot.add(this.rect(0.2, 0.5, 0.06, base.clone().multiplyScalar(0.8), 1, 0.05, cabX - 0.02));
  }
}
