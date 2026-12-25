import * as THREE from "three";
import type { Orientation, VehicleKind, VehicleLength } from "../engine";
import {
  ROCK_BASE,
  ROCK_LIGHT,
  ROCK_TOP,
  WRECK_BODY,
  WRECK_RIM,
  WRECK_SCORCH,
  WRECK_SMOKE,
  mixHex,
  resolveVehicleColor,
  roofMarkFor,
  shadeHex,
} from "./palette";
import {
  arrowShape,
  crackShape,
  diamondShape,
  roundedRectShape,
  roundedRingShape,
  rockShape,
  triangleShape,
} from "./shapes";

/** Enamel-plate ink colours shared by every vehicle. */
const NAVY = "#0c1124";
const PAPER = "#f3f0e6";
const GLASS = "#e9f2ff";
const TYRE = "#0f1430";
const SUN = "#ffc72c";
const TAIL = "#ff3d3d";
/** Red of the hazard-warning triangle on a broken car. */
const HAZARD = "#e5342e";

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
  /** Selection outline (sun-yellow ring with a navy edge), hidden until selected. */
  ring: THREE.Object3D;
}

/** Visual width of a vehicle body across its lane, in cells. */
const BODY_WIDTH = 0.72;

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
  /** Materials made for one object each (smoke puffs fade on their own), released with the cache. */
  private readonly ownedMaterials: THREE.MeshBasicMaterial[] = [];

  /**
   * Chooses the final body colour for a vehicle.
   *
   * @param spec - Vehicle visual spec.
   * @returns A `#rrggbb` colour string.
   */
  static resolveColor(spec: Pick<VehicleVisualSpec, "kind" | "color" | "index">): string {
    return resolveVehicleColor(spec);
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
    // Three stacked rects (larger and fainter outward) fake a blur without a post-process pass.
    for (const [grow, opacity] of [
      [0.2, 0.1],
      [0.1, 0.12],
      [0, 0.14],
    ] as const) {
      const shadow = this.rect(
        (horizontal ? bodyLength + 0.12 : BODY_WIDTH + 0.22) + grow,
        (horizontal ? BODY_WIDTH + 0.22 : bodyLength + 0.12) + grow,
        0.24 + grow / 2,
        NAVY,
        opacity,
      );
      shadow.position.set(0.04, -0.07, 0);
      root.add(shadow);
    }

    this.addWheels(pivot, bodyLength, spec.length === 3);
    if (spec.kind === "escape") {
      // The escape car is the one that matters: a thick white rim inside a navy edge makes
      // it stand out whatever colours its neighbours have. White, not yellow: yellow is the
      // selection ring, and the two must never be confused.
      pivot.add(this.rect(bodyLength + 0.3, BODY_WIDTH + 0.3, 0.34, NAVY, 1, 0.012));
      pivot.add(this.rect(bodyLength + 0.22, BODY_WIDTH + 0.22, 0.3, PAPER, 1, 0.02));
    }
    // A darker enamel rim under the body gives the pictogram its crisp, plate-like edge.
    pivot.add(this.rect(bodyLength + 0.06, BODY_WIDTH + 0.06, 0.24, base.clone().multiplyScalar(0.62), 1, 0.025));

    if (spec.length === 3) this.addTruck(pivot, bodyLength, base);
    else this.addCar(pivot, bodyLength, base);

    this.addRoofMark(pivot, spec, spec.length === 3 ? -0.44 : -0.08);

    // Headlights (front, +x) and tail lights (rear).
    for (const side of [-1, 1]) {
      pivot.add(this.rect(0.07, 0.13, 0.03, PAPER, 1, 0.08, bodyLength / 2 - 0.07, side * 0.2));
      pivot.add(this.rect(0.06, 0.13, 0.03, TAIL, 1, 0.08, -bodyLength / 2 + 0.06, side * 0.2));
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
    group.add(this.rect(w, h, 0.26, SUN, 0.38));
    // Dashes along each edge (the corners stay open, which reads as "dotted").
    const dash = 0.14;
    const step = 0.26;
    for (let x = -w / 2 + 0.2; x <= w / 2 - 0.2; x += step) {
      for (const sign of [-1, 1]) {
        const d = this.rect(dash, 0.06, 0.02, NAVY, 1, 0.01, x, (sign * h) / 2);
        group.add(d);
      }
    }
    for (let y = -h / 2 + 0.2; y <= h / 2 - 0.2; y += step) {
      for (const sign of [-1, 1]) {
        const d = this.rect(0.06, dash, 0.02, NAVY, 1, 0.01, (sign * w) / 2, y);
        group.add(d);
      }
    }
    // Ghost sits above the board but below real vehicles.
    this.liftRenderOrder(group, 150);
    return group;
  }

  /**
   * Builds a one-cell boulder: a soft shadow, a dark base, a lighter top face and a small
   * highlight. Flat shapes only, like everything else on the board.
   *
   * @param variant - Picks one of three outlines, so neighbouring rocks differ.
   * @returns A group centred on the origin (position it at the cell centre).
   */
  createRock(variant: number): THREE.Group {
    const group = new THREE.Group();
    const shadow = this.rect(0.8, 0.8, 0.34, NAVY, 0.16, 0, 0.04, -0.07);
    group.add(shadow);
    group.add(this.layer(this.shape(`rock:${variant}:0.42`, () => rockShape(variant, 0.42), ROCK_BASE), 0.01));
    const top = this.layer(this.shape(`rock:${variant}:0.3`, () => rockShape(variant + 1, 0.3), ROCK_TOP), 0.02);
    top.position.set(-0.04, 0.05, 0.02);
    group.add(top);
    const highlight = this.rect(0.16, 0.07, 0.03, ROCK_LIGHT, 0.85, 0.03, -0.1, 0.13);
    highlight.rotation.z = 0.5;
    group.add(highlight);
    // Above the field and below every vehicle and the hint ghost.
    this.liftRenderOrder(group, 40);
    return group;
  }

  /**
   * Builds a broken-down car that never moves: faded grey-brown paint, a smashed windscreen,
   * a missing wheel, a scorched nose, and a red hazard triangle on the roof so it is
   * recognisable without relying on colour. It lies slightly crooked inside its own cells.
   *
   * @param length - Cells covered along its axis (2 car, 3 truck-sized).
   * @param orientation - Axis it lies along.
   * @param tilt - Small rotation in radians (the crooked angle), kept inside its cells.
   * @returns A group centred on the origin (position it at the centre of its cells).
   */
  createWreck(length: VehicleLength, orientation: Orientation, tilt: number): THREE.Group {
    const group = new THREE.Group();
    const pivot = new THREE.Group();
    group.add(pivot);
    const bodyLength = length - 0.14;
    const horizontal = orientation === "horizontal";

    // Shadow stays on the group, so it falls down-right in screen space whatever the axis.
    for (const [grow, opacity] of [
      [0.2, 0.1],
      [0.1, 0.12],
      [0, 0.14],
    ] as const) {
      const shadow = this.rect(
        (horizontal ? bodyLength + 0.12 : BODY_WIDTH + 0.22) + grow,
        (horizontal ? BODY_WIDTH + 0.22 : bodyLength + 0.12) + grow,
        0.24 + grow / 2,
        NAVY,
        opacity,
      );
      shadow.position.set(0.04, -0.07, 0);
      group.add(shadow);
    }

    // Three wheels: the front-right one has come off and left a dark mark on the ground.
    const wheelX = [-bodyLength / 2 + 0.34, bodyLength / 2 - 0.34];
    for (const x of wheelX) {
      for (const side of [-1, 1]) {
        if (x > 0 && side === -1) continue;
        pivot.add(this.rect(0.26, 0.1, 0.04, TYRE, 1, 0.005, x, side * (BODY_WIDTH / 2 + 0.03)));
      }
    }
    pivot.add(this.rect(0.2, 0.12, 0.05, WRECK_SCORCH, 0.5, 0.004, wheelX[1], -(BODY_WIDTH / 2 + 0.03)));

    pivot.add(this.rect(bodyLength + 0.06, BODY_WIDTH + 0.06, 0.24, WRECK_RIM, 1, 0.025));
    pivot.add(this.rect(bodyLength, BODY_WIDTH, 0.2, WRECK_BODY, 1, 0.03));
    // Scorched, crumpled nose.
    pivot.add(this.rect(0.34, BODY_WIDTH - 0.1, 0.08, WRECK_SCORCH, 0.55, 0.045, bodyLength / 2 - 0.2));
    pivot.add(this.rect(0.12, 0.3, 0.04, shadeHex(WRECK_BODY, 0.7), 1, 0.05, bodyLength / 2 - 0.1, 0.12));

    // Cabin: dull glass with two cracks across it. A truck-sized wreck has its cab at the front.
    const cabinX = length === 3 ? bodyLength / 2 - 0.55 : -0.08;
    const cabinLength = length === 3 ? 0.6 : 0.74;
    const glass = mixHex("#e9f2ff", WRECK_BODY, 0.5);
    pivot.add(this.rect(cabinLength, 0.58, 0.12, glass, 1, 0.055, cabinX));
    for (const angle of [0.55, -0.4]) {
      const crack = this.layer(this.shape(`crack:${cabinLength}`, () => crackShape(cabinLength * 0.8, 0.035), NAVY, 0.85), 0.065);
      crack.position.set(cabinX, angle > 0 ? 0.05 : -0.08, 0.065);
      crack.rotation.z = angle * 0.5;
      pivot.add(crack);
    }
    pivot.add(this.rect(cabinLength - 0.34, 0.52, 0.09, shadeHex(WRECK_BODY, 0.85), 1, 0.07, cabinX - 0.01));

    // Hazard triangle: red with a paper centre, on the roof, drawn above everything else on the car.
    const warning = this.layer(this.shape("hazard-o", () => triangleShape(0.2), HAZARD, 1), 0.085);
    const warningInner = this.layer(this.shape("hazard-i", () => triangleShape(0.1), "#f3f0e6", 1), 0.09);
    warning.position.set(cabinX - 0.01, 0, 0.085);
    warningInner.position.set(cabinX - 0.01, -0.02, 0.09);
    // A triangle drawn pointing up in the car's frame should point "up" on screen.
    warning.rotation.z = warningInner.rotation.z = horizontal ? 0 : Math.PI / 2;
    pivot.add(warning, warningInner);

    pivot.rotation.z = (horizontal ? 0 : -Math.PI / 2) + tilt;
    this.liftRenderOrder(group, 40);
    return group;
  }

  /**
   * Creates one puff of smoke with its own material, so its fade does not touch any shared one.
   * It starts fully transparent; the renderer animates it up and out.
   *
   * @returns The puff mesh and its material.
   */
  createSmokePuff(): { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial } {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(WRECK_SMOKE),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.ownedMaterials.push(material);
    const mesh = new THREE.Mesh(this.geometry("smoke", () => roundedRectShape(0.3, 0.3, 0.15)), material);
    // Above the wreck (up to 130) but under the hint ghost (150) and every vehicle (200+).
    mesh.renderOrder = 145;
    return { mesh, material };
  }

  /**
   * Fixes a mesh's depth and draw order together, which {@link VehicleMeshFactory.shape} does not.
   *
   * @param mesh - Mesh to place.
   * @param z - Local depth.
   * @returns The same mesh.
   */
  private layer(mesh: THREE.Mesh, z: number): THREE.Mesh {
    mesh.position.z = z;
    mesh.renderOrder = Math.round(z * 1000);
    return mesh;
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
    for (const material of this.ownedMaterials) material.dispose();
    this.geometries.clear();
    this.materials.clear();
    this.ownedMaterials.length = 0;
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
   * Builds the selection ring: a sun-yellow ring with a navy outer edge so it
   * reads on both the paper board and any enamel colour (a shape cue, not just colour).
   *
   * @param width - Ring width in cells.
   * @param height - Ring height in cells.
   * @returns A hidden group; the renderer toggles `visible`.
   */
  private createSelectionRing(width: number, height: number): THREE.Group {
    const group = new THREE.Group();
    const outer = new THREE.Mesh(
      this.geometry(`ring-o:${width}:${height}`, () => roundedRingShape(width + 0.08, height + 0.08, 0.34, 0.13)),
      this.material(NAVY, 1),
    );
    outer.position.z = 0.1;
    outer.renderOrder = 99;
    const inner = new THREE.Mesh(
      this.geometry(`ring-i:${width}:${height}`, () => roundedRingShape(width, height, 0.3, 0.07)),
      this.material(SUN, 1),
    );
    inner.position.z = 0.11;
    inner.renderOrder = 100;
    group.add(outer, inner);
    group.visible = false;
    return group;
  }

  /**
   * Builds the "held by another player" ring (co-op): a wide band in that player's colour inside a
   * navy edge. It is wider than the selection ring and never sun-yellow, so the two differ in shape
   * as well as colour.
   *
   * @param orientation - Vehicle orientation.
   * @param length - Vehicle length in cells.
   * @param color - The holder's colour.
   * @returns A visible group to add to the vehicle root.
   */
  createHoldRing(orientation: "horizontal" | "vertical", length: number, color: string): THREE.Group {
    const width = orientation === "horizontal" ? length - 0.02 : 1.04;
    const height = orientation === "horizontal" ? 1.04 : length - 0.02;
    const group = new THREE.Group();
    const outer = new THREE.Mesh(
      this.geometry(`hold-o:${width}:${height}`, () => roundedRingShape(width + 0.14, height + 0.14, 0.36, 0.2)),
      this.material(NAVY, 1),
    );
    outer.position.z = 0.1;
    outer.renderOrder = 99;
    const inner = new THREE.Mesh(
      this.geometry(`hold-i:${width}:${height}`, () => roundedRingShape(width + 0.06, height + 0.06, 0.32, 0.13)),
      this.material(color, 1),
    );
    inner.position.z = 0.11;
    inner.renderOrder = 100;
    group.add(outer, inner);
    this.liftRenderOrder(group, 200);
    return group;
  }

  /**
   * Adds tyre stubs that poke out slightly beyond the body sides.
   *
   * @param pivot - Group to add to.
   * @param bodyLength - Body length in cells.
   * @param truck - Three axles instead of two.
   */
  private addWheels(pivot: THREE.Group, bodyLength: number, truck: boolean): void {
    const xs = truck ? [-0.9, 0.05, 0.88] : [-bodyLength / 2 + 0.34, bodyLength / 2 - 0.34];
    for (const x of xs) {
      // One slim bar per axle, drawn under the body, so only the ends show.
      pivot.add(this.rect(0.3, BODY_WIDTH + 0.12, 0.05, TYRE, 1, 0.005, x));
    }
  }

  /**
   * Adds the body of a 2-cell car: flat enamel body, glass band and roof panel.
   *
   * @param pivot - Group to add to.
   * @param bodyLength - Body length in cells.
   * @param base - Body colour.
   */
  private addCar(pivot: THREE.Group, bodyLength: number, base: THREE.Color): void {
    pivot.add(this.rect(bodyLength, BODY_WIDTH, 0.2, base, 1, 0.03));
    // A paler strip along one edge is the enamel sheen (no lighting needed).
    pivot.add(this.rect(bodyLength - 0.34, 0.07, 0.03, PAPER, 0.4, 0.04, 0, BODY_WIDTH / 2 - 0.09));
    const cabinX = -0.08;
    // Glass is wider than the roof, so the leftover bands read as windscreens.
    pivot.add(this.rect(0.74, 0.58, 0.12, GLASS, 1, 0.05, cabinX));
    pivot.add(this.rect(0.4, 0.52, 0.09, base.clone().lerp(new THREE.Color(PAPER), 0.12), 1, 0.06, cabinX - 0.01));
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
    pivot.add(this.rect(cargoLength, BODY_WIDTH - 0.04, 0.12, base.clone().lerp(new THREE.Color(PAPER), 0.3), 1, 0.04, cargoX));
    // Ribs read as a corrugated container lid from above.
    for (const offset of [-0.55, -0.18, 0.18, 0.55]) {
      pivot.add(this.rect(0.04, BODY_WIDTH - 0.2, 0.01, NAVY, 0.22, 0.05, cargoX + offset));
    }
    pivot.add(this.rect(cabLength, BODY_WIDTH, 0.2, base, 1, 0.03, cabX));
    pivot.add(this.rect(0.09, 0.07, 0.03, PAPER, 0.4, 0.04, cabX - 0.1, BODY_WIDTH / 2 - 0.09));
    pivot.add(this.rect(0.3, 0.56, 0.1, GLASS, 1, 0.055, cabX + 0.18));
    pivot.add(this.rect(0.22, 0.48, 0.08, base.clone().lerp(new THREE.Color(PAPER), 0.12), 1, 0.06, cabX - 0.12));
  }

  /**
   * Adds a roof marking. The escape vehicle gets a bold arrow toward its front
   * plus twin stripes; other vehicles get a mark chosen from their palette
   * index so neighbours with similar hues still differ by shape.
   *
   * @param pivot - Group to add to.
   * @param spec - Vehicle spec (kind and index).
   * @param roofX - Local x of the roof centre.
   */
  private addRoofMark(pivot: THREE.Group, spec: VehicleVisualSpec, roofX: number): void {
    const z = 0.07;
    if (spec.kind === "escape") {
      const bodyLength = spec.length - 0.14;
      for (const side of [-1, 1]) {
        pivot.add(this.rect(bodyLength - 0.28, 0.06, 0.01, PAPER, 1, 0.065, 0, side * 0.22));
      }
      // Larger than before so the heading of the escape car reads at a glance.
      const arrow = this.shape("arrow-escape", () => arrowShape(0.46, 0.28, 0.12), PAPER, 1);
      arrow.position.set(roofX, 0, z);
      pivot.add(arrow);
      return;
    }
    const mark = roofMarkFor(spec.index);
    if (mark === "bar") {
      pivot.add(this.rect(0.3, 0.08, 0.02, PAPER, 0.95, z, roofX));
    } else if (mark === "pair") {
      for (const dx of [-0.08, 0.08]) pivot.add(this.rect(0.1, 0.1, 0.02, PAPER, 0.95, z, roofX + dx));
    } else if (mark === "diamond") {
      const diamond = this.shape("diamond", () => diamondShape(0.14), PAPER, 0.95);
      diamond.position.set(roofX, 0, z);
      pivot.add(diamond);
    } else if (mark === "ring") {
      const ring = new THREE.Mesh(
        this.geometry("mark-ring", () => roundedRingShape(0.26, 0.26, 0.13, 0.05)),
        this.material(PAPER, 0.95),
      );
      ring.position.set(roofX, 0, z);
      ring.renderOrder = Math.round(z * 1000);
      pivot.add(ring);
    }
  }
}
