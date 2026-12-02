/** Public API of the Three.js rendering layer (visual projection + pointer input only). */
export { AnimationController } from "./AnimationController";
export { BoardRenderer } from "./BoardRenderer";
export { BoardScene, BOARD_PADDING } from "./BoardScene";
export { GridMapper } from "./GridMapper";
export type { CameraBounds, CellPoint, WorldPoint } from "./GridMapper";
export { PointerController } from "./PointerController";
export type { DragBounds, PointerCallbacks } from "./PointerController";
export { VehicleMeshFactory } from "./VehicleMeshFactory";
export { VEHICLE_PALETTE, ESCAPE_COLOR, ROOF_MARKS, resolveVehicleColor, roofMarkFor } from "./palette";
export type { RoofMark } from "./palette";
