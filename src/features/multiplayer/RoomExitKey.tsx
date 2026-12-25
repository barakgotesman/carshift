import { useState } from "react";
import { ModalDialog } from "../../components/common/ModalDialog";
import { PlateKey } from "../../components/common/PlateKey";
import { useI18n } from "../../hooks/useI18n";
import { playSound } from "../../hooks/useSound";
import type { RoomClient } from "../../services/multiplayer/room-client";

/** Props of {@link RoomExitKey}. */
export interface RoomExitKeyProps {
  client: RoomClient;
  isHost: boolean;
  /** `icon` for the lobby's bottom bar, `md` for a labelled key. */
  size?: "icon" | "md";
}

/**
 * The way out of a room. A guest simply leaves. The host closes the room for everyone, which sends
 * every guest out too, so it asks first. Hosts get only this key: for them leaving and closing
 * would be the same thing.
 *
 * @param props - See {@link RoomExitKeyProps}.
 * @returns The key, and the confirmation while it is open.
 */
export function RoomExitKey({ client, isHost, size = "md" }: RoomExitKeyProps) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);

  if (!isHost) {
    return (
      <PlateKey
        size={size}
        icon="back"
        tone="night"
        label={size === "icon" ? t("mp.leave") : undefined}
        className="rtl:[&_svg]:-scale-x-100"
        onClick={() => client.leave()}
      >
        {size === "icon" ? null : t("mp.leave")}
      </PlateKey>
    );
  }

  return (
    <>
      <PlateKey
        size={size}
        icon="close"
        tone="night"
        label={size === "icon" ? t("mp.closeRoom") : undefined}
        onClick={() => {
          playSound("ui-click");
          setConfirming(true);
        }}
      >
        {size === "icon" ? null : t("mp.closeRoom")}
      </PlateKey>
      {confirming ? (
        <ModalDialog title={t("mp.closeTitle")} onEscape={() => setConfirming(false)} onClose={() => setConfirming(false)}>
          <p className="text-sm text-muted">{t("mp.closeBody")}</p>
          <div className="flex flex-col gap-3">
            {/* Keeping the room is the safe, highlighted answer; closing is the plain one. */}
            <PlateKey tone="blue" size="lg" icon="play" onClick={() => setConfirming(false)}>
              {t("mp.closeCancel")}
            </PlateKey>
            <PlateKey
              icon="close"
              onClick={() => {
                playSound("ui-click");
                setConfirming(false);
                client.close();
              }}
            >
              {t("mp.closeConfirm")}
            </PlateKey>
          </div>
        </ModalDialog>
      ) : null}
    </>
  );
}
