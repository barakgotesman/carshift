import * as THREE from "three";
import type { Orientation, VehicleKind, VehicleLength } from "../engine";
import { roundedRectShape, roundedRingShape, starShape } from "./shapes";

/** Toy-body colours for ordinary vehicles (tomato is reserved for the escape car). */
export const VEHICLE_PALETTE = [
  "#4a9fe0", // sky
  "#3fb68b", // mint
  "#f2b632", // sunflower
  "#8a6fd1", // grape
  "#ee7bb0", // bubblegum
  "#2ba6a4", // teal
  "#9bc53d", // lime
  "#2f4e8c", // navy
] as const;

/** Colour of the escape vehicle: tomato, plus stripes and a star so colour is not the only cue. */
export const ESCAPE_COLOR = "#e8452c";

/** Shared toy palette. */
const INK = "#2b2118";
const CREAM = "#fff5e0";
const GLASS = "#cfe8f2";
const TYRE = "#1a1511";

/** Roof decal kinds; every palette slot gets one so cars differ by shape, not just colour. */
const DECALS = ["none", "stripe", "dots", "cross", "ring"] as const;
type Decal = (typeof DECALS)[number];

/** What the factory needs to know to draw one vehicle (all from level data). */
export interface VehicleVisualSpec {
  kind: VehicleKind;
  length: VehicleLength;
  orientation: Orientation;
  /** Hex colour; falls back to the palette when missing or malformed. */
  color?: string;
  /** Index used to pick a palette colour and roof decal deterministically. */
  index: number;
  /** +1: front points right/down; -1: front points left/up. */
  facing: 1 | -1;
}

/** Meshes making up one vehicle. */
export interface VehicleMesh {
  /** Positioned by the renderer at the vehicle's centre. */
  root: THREE.Group;
  /** Rotated to the vehicle's axis; scaled for select/hint/squash emphasis. */
  pivot: THREE.Group;
  /** Selection outline (cream ring with an ink edge), hidden until selected. */
  ring: THREE.Object3D;
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
/** Visual width of a vehicle body across its lane, in cells. */
const BODY_WIDTH = 0.7;

/**
 * Builds chunky, flat, top-down toy vehicles from rounded rectangles:
 * wheels, a thick ink outline, a glossy body, glass and a roof decal.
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
    // down-right in screen space, whatever the vehicle orientation.
    const horizontal = spec.orientation === "horizontal";
    const shadow = this.rect(
      horizontal ? bodyLength + 0.12 : BODY_WIDTH + 0.22,
      horizontal ? BODY_WIDTH + 0.22 : bodyLength + 0.12,
      0.24,
      "#000000",
      0.25,
    );
    shadow.position.set(0.05, -0.06, 0);
    root.add(shadow);

    this.addWheels(pivot, bodyLength, spec.length === 3);
    // Thick ink outline gives the toy its crisp, sticker-like silhouette.
    pivot.add(this.rect(bodyLength + 0.1, BODY_WIDTH + 0.1, 0.26, INK, 1, 0.02));

    if (spec.length === 3) this.addTruck(pivot, bodyLength, base);
    else this.addCar(pivot, bodyLength, base);

    this.addRoofDecal(pivot, spec, spec.length === 3 ? -0.44 : -0.08);

    // Headlights (front, +x) and tail lights (rear).
    for (const side of [-1, 1]) {
      pivot.add(this.rect(0.07, 0.13, 0.03, CREAM, 1, 0.08, bodyLength / 2 - 0.07, side * 0.2));
      pivot.add(this.rect(0.06, 0.13, 0.03, "#d62f2f", 1, 0.08, -bodyLength / 2 + 0.06, side * 0.2));
    }

    // Rotate the +x-facing model to the vehicle axis and facing.
    pivot.rotation.z = horizontal
      ? spec.facing === 1
        ? 0
        : Math.PI
      : spec.facing === 1
        ? -Math.PI / 2
        : Math.PI / 2;

    const ring = this.createSelectionRing(
      horizontal ? spec.length - 0.02 : 1.04,
      horizontal ? 1.04 : spec.length - 0.02,
    );
    root.add(ring);
    this.liftRenderOrder(root, 200);

    return { root, pivot, ring };
  }

  /**
   * Builds a dashed "ghost" outline with a faint fill, used for hints.
   *
   * @param orientation - Vehicle orientation.
   * @param length - Vehicle length in cells.
   * @returns A group centred on the origin (position it at the destination).
   */
  createGhost(orientation: Orientation, length: VehicleLength): THREE.Group {
    const horizontal = orientation === "horizontal";
    const w = horizontal ? length - 0.12 : 0.88;
    const h = horizontal ? 0.88 : length - 0.12;
    const group = new THREE.Group();
    group.add(this.rect(w, h, 0.26, CREAM, 0.28));
    // Dashes along each edge (the corners stay open, which reads as "dotted").
    const dash = 0.14;
    const step = 0.26;
    for (let x = -w / 2 + 0.2; x <= w / 2 - 0.2; x += step) {
      for (const sign of [-1, 1]) {
        const d = this.rect(dash, 0.05, 0.02, CREAM, 1, 0.01, x, (sign * h) / 2);
        group.add(d);
      }
    }
    for (let y = -h / 2 + 0.2; y <= h / 2 - 0.2; y += step) {
      for (const sign of [-1, 1]) {
        const d = this.rect(0.05, dash, 0.02, CREAM, 1, 0.01, (sign * w) / 2, y);
        group.add(d);
      }
    }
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
   * Returns a flat polygon mesh from a cached shape (chevrons, stars).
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

  /** Releases every cached geometry and material. */
  dispose(): void {
    for (const geometry of this.geometries.values()) geometry.dispose();
    for (const material of this.materials.values()) material.dispose();
    this.geometries.clear();
    this.materials.clear();
  }

  /**
   * Raises the draw order of every mesh in a group, keeping their relative order.
   *
   * @param group - Object whose meshes are adjusted.
   * @param amount - Value added to each mesh renderOrder.
   */
  private liftRenderOrder(group: THREE.Object3D, amount: number): void {
    group.traverse((object) => {
      if (object instanceof THREE.Mesh) object.renderOrder += amount;
    });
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
   * Builds the selection ring: a cream ring with a thin ink outer edge so it
   * reads on both felt and coloured toys (a shape cue, not just colour).
   *
   * @param width - Ring width in cells.
   * @param height - Ring height in cells.
   * @returns A hidden group; the renderer toggles `visible`.
   */
  private createSelectionRing(width: number, height: number): THREE.Group {
    const group = new THREE.Group();
    const outer = new THREE.Mesh(
      this.geometry(`ring-o:${width}:${height}`, () => roundedRingShape(width + 0.08, height + 0.08, 0.34, 0.13)),
      this.material(INK, 1),
    );
    outer.position.z = 0.1;
    outer.renderOrder = 99;
    const inner = new THREE.Mesh(
      this.geometry(`ring-i:${width}:${height}`, () => roundedRingShape(width, height, 0.3, 0.07)),
      this.material(CREAM, 1),
    );
    inner.position.z = 0.11;
    inner.renderOrder = 100;
    group.add(outer, inner);
    group.visible = false;
    return group;
  }

  /**
   * Adds tyres that poke out slightly beyond the body sides.
   *
   * @param pivot - Group to add to.
   * @param bodyLength - Body length in cells.
   * @param truck - Three axles instead of two.
   */
  private addWheels(pivot: THREE.Group, bodyLength: number, truck: boolean): void {
    const xs = truck ? [-0.9, 0.05, 0.88] : [-bodyLength / 2 + 0.34, bodyLength / 2 - 0.34];
    for (const x of xs) {
      for (const side of [-1, 1]) {
        pivot.add(this.rect(0.34, 0.16, 0.06, TYRE, 1, 0.005, x, side * (BODY_WIDTH / 2 + 0.02)));
      }
    }
  }

  /**
   * Adds the body of a 2-cell car: body, gloss, glass and roof.
   *
   * @param pivot - Group to add to.
   * @param bodyLength - Body length in cells.
   * @param base - Body colour.
   */
  private addCar(pivot: THREE.Group, bodyLength: number, base: THREE.Color): void {
    pivot.add(this.rect(bodyLength, BODY_WIDTH, 0.22, base, 1, 0.03));
    // Pale strip along the upper edge fakes toy-plastic gloss (no lighting needed).
    pivot.add(this.rect(bodyLength - 0.34, 0.09, 0.04, "#ffffff", 0.35, 0.04, 0, BODY_WIDTH / 2 - 0.1));
    const cabinX = -0.08;
    pivot.add(this.rect(0.72, 0.6, 0.14, INK, 1, 0.05, cabinX));
    pivot.add(this.rect(0.66, 0.54, 0.12, GLASS, 1, 0.055, cabinX));
    pivot.add(this.rect(0.4, 0.5, 0.1, base.clone().multiplyScalar(0.88), 1, 0.06, cabinX));
  }

  /**
   * Adds the body of a 3-cell truck: cab at the front, cargo box behind.
   *
   * @param pivot - Group to add to.
   * @param bodyLength - Body length in cells.
   * @param base - Cab colour.
   */
  private addTruck(pivot: THREE.Group, bodyLength: number, base: THREE.Color): void {
    const cabLength = 0.82;
    const gap = 0.06;
    const cargoLength = bodyLength - cabLength - gap;
    const cargoX = -bodyLength / 2 + cargoLength / 2;
    const cabX = bodyLength / 2 - cabLength / 2;
    pivot.add(this.rect(cargoLength + 0.06, BODY_WIDTH - 0.02, 0.14, INK, 1, 0.03, cargoX));
    pivot.add(this.rect(cargoLength, BODY_WIDTH - 0.08, 0.12, base.clone().multiplyScalar(1.12), 1, 0.04, cargoX));
    // Slats read as a loaded wooden crate from above.
    for (const offset of [-0.55, -0.18, 0.18, 0.55]) {
      pivot.add(this.rect(0.04, BODY_WIDTH - 0.22, 0.01, INK, 0.28, 0.05, cargoX + offset));
    }
    pivot.add(this.rect(cabLength, BODY_WIDTH, 0.22, base, 1, 0.03, cabX));
    pivot.add(this.rect(0.09, 0.09, 0.04, "#ffffff", 0.35, 0.04, cabX - 0.1, BODY_WIDTH / 2 - 0.1));
    pivot.add(this.rect(0.3, 0.56, 0.1, INK, 1, 0.05, cabX + 0.18));
    pivot.add(this.rect(0.25, 0.5, 0.08, GLASS, 1, 0.055, cabX + 0.18));
    pivot.add(this.rect(0.22, 0.48, 0.08, base.clone().multiplyScalar(0.88), 1, 0.06, cabX - 0.12));
  }

  /**
   * Adds a roof marking. The escape car gets twin racing stripes and a star;
   * other vehicles get a decal chosen from their palette index so neighbours
   * with similar hues still differ by shape.
   *
   * @param pivot - Group to add to.
   * @param spec - Vehicle spec (kind and index).
   * @param roofX - Local x of the roof centre.
   */
  private addRoofDecal(pivot: THREE.Group, spec: VehicleVisualSpec, roofX: number): void {
    const z = 0.07;
    if (spec.kind === "escape") {
      const bodyLength = spec.length - 0.14;
      for (const side of [-1, 1]) {
        pivot.add(this.rect(bodyLength - 0.28, 0.07, 0.02, CREAM, 1, 0.065, 0, side * 0.17));
      }
      const star = this.shape("star", () => starShape(0.17, 0.065), CREAM, 1);
      star.position.set(roofX, 0, z);
      pivot.add(star);
      return;
    }
    const decal: Decal = DECALS[spec.index % DECALS.length] ?? "none";
    if (decal === "stripe") {
      pivot.add(this.rect(0.3, 0.08, 0.03, CREAM, 0.95, z, roofX));
    } else if (decal === "dots") {
      for (const dx of [-0.08, 0.08]) pivot.add(this.rect(0.11, 0.11, 0.055, CREAM, 0.95, z, roofX + dx));
    } else if (decal === "cross") {
      pivot.add(this.rect(0.3, 0.07, 0.02, CREAM, 0.95, z, roofX));
      pivot.add(this.rect(0.07, 0.3, 0.02, CREAM, 0.95, z, roofX));
    } else if (decal === "ring") {
      const ring = new THREE.Mesh(
        this.geometry("decal-ring", () => roundedRingShape(0.26, 0.26, 0.13, 0.05)),
        this.material(CREAM, 0.95),
      );
      ring.position.set(roofX, 0, z);
      ring.renderOrder = Math.round(z * 1000);
      pivot.add(ring);
    }
  }
}
