import { BoardThumb } from "../../components/common/BoardThumb";
import { PlateKey } from "../../components/common/PlateKey";
import type { LevelDefinition } from "../../game/engine";
import { useI18n } from "../../hooks/useI18n";
import { formatShortDate } from "../../utils/format-date";
import { ShareActions } from "../sharing/ShareActions";

/** Props of {@link MapCard}. */
export interface MapCardProps {
  map: LevelDefinition;
  /** Whether the "More" menu of this card is open. */
  menuOpen: boolean;
  /** True while this card waits for the second tap that confirms a delete. */
  confirmingDelete: boolean;
  onToggleMenu(): void;
  onDuplicate(): void;
  onDelete(): void;
}

/**
 * One saved map: its picture, name and a few facts as chips, with the two things people do most
 * (Play and Edit) always in reach. Duplicate, Share, Copy JSON and Delete live behind "More", so a
 * list of maps is not a wall of equal keys.
 *
 * @param props - See {@link MapCardProps}.
 * @returns A list item.
 */
export function MapCard({ map, menuOpen, confirmingDelete, onToggleMenu, onDuplicate, onDelete }: MapCardProps) {
  const { t } = useI18n();
  const rocks = map.obstacles?.filter((block) => block.kind === "rock").length ?? 0;
  const wrecks = map.obstacles?.filter((block) => block.kind === "wreck").length ?? 0;
  const date = formatShortDate(map.createdAt);
  return (
    <li className="plate plate-night flex flex-col gap-3 p-3 sm:flex-row sm:gap-4 sm:p-4">
      <BoardThumb level={map} className="mx-auto w-full max-w-[14rem] sm:mx-0 sm:w-40 sm:max-w-none" />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-2">
          <h2 className="break-words font-display text-xl font-black leading-tight">{map.title}</h2>
          {/* The facts as small chips: what the map is like, at a glance. */}
          <ul className="flex list-none flex-wrap gap-1.5 text-xs font-bold">
            <li className="well px-2.5 py-1">{t(`difficulty.${map.difficulty}` as const)}</li>
            {rocks > 0 ? <li className="well px-2.5 py-1">{t("gen.rocksCount", { n: rocks })}</li> : null}
            {wrecks > 0 ? <li className="well px-2.5 py-1">{t("gen.wrecksCount", { n: wrecks })}</li> : null}
            {map.tags?.includes("generated") ? <li className="well px-2.5 py-1">{t("maps.generated")}</li> : null}
            {date ? (
              <li dir="ltr" className="well px-2.5 py-1 font-normal text-muted">
                {date}
              </li>
            ) : null}
          </ul>
        </div>

        <div className="mt-auto flex flex-wrap gap-2">
          <PlateKey to={`/play/${map.id}`} tone="green" icon="go">
            {t("maps.play")}
          </PlateKey>
          <PlateKey to={`/create/${map.id}`} tone="blue">
            {t("maps.edit")}
          </PlateKey>
          {/* The name says which map it belongs to, since every card has one of these. */}
          <PlateKey
            tone="paper"
            aria-expanded={menuOpen}
            aria-label={t("maps.moreFor", { title: map.title })}
            onClick={onToggleMenu}
          >
            {t("maps.more")}
          </PlateKey>
        </div>

        {menuOpen ? (
          <div className="well flex flex-wrap gap-2 p-2">
            <PlateKey size="sm" onClick={onDuplicate}>
              {t("maps.duplicate")}
            </PlateKey>
            <ShareActions level={map} compact />
            <PlateKey size="sm" tone={confirmingDelete ? "orange" : "paper"} onClick={onDelete}>
              {confirmingDelete ? t("maps.confirmDelete") : t("maps.delete")}
            </PlateKey>
          </div>
        ) : null}
      </div>
    </li>
  );
}
