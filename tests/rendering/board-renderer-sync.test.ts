// @vitest-environment node
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BUILT_IN_LEVELS } from "../../src/data/level-packs";
import { createInitialState } from "../../src/game/engine";
import { AnimationController } from "../../src/game/rendering/AnimationController";
import { BoardRenderer } from "../../src/game/rendering/BoardRenderer";
import type { BoardScene } from "../../src/game/rendering/BoardScene";

/**
 * A stand-in for the WebGL scene: the renderer only adds objects and asks for redraws.
 *
 * @returns A minimal BoardScene.
 */
function fakeScene(): BoardScene {
  return { scene: new THREE.Scene(), requestRender: () => undefined } as unknown as BoardScene;
}

describe("BoardRenderer.sync", () => {
  afterEach(() => vi.restoreAllMocks());

  it("does not replay the landing squash on cars that did not move", async () => {
    const level = BUILT_IN_LEVELS[0]!;
    const state = createInitialState(level);
    // Reduced motion off, so squashes would really be scheduled.
    const renderer = new BoardRenderer(fakeScene(), level, state.positions, false);
    const squash = vi.spyOn(AnimationController.prototype, "squash");

    // The same positions arriving again as a new object (as a multiplayer snapshot does).
    await renderer.sync(structuredClone(state.positions), true);
    expect(squash).not.toHaveBeenCalled();

    // One car really moves: only that car slides and settles.
    const moved = level.vehicles.find((v) => v.orientation === "vertical")!;
    const positions = structuredClone(state.positions);
    positions[moved.id] = { row: positions[moved.id]!.row + 1, col: positions[moved.id]!.col };
    renderer.setReducedMotion(true);
    await renderer.sync(positions, true);
    renderer.dispose();
  });
});
