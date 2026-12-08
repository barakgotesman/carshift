import { useState } from "react";

/** Props of {@link UserAvatar}. */
export interface UserAvatarProps {
  /** The person's name, used for the fallback initial. */
  name?: string;
  /** Address of the profile photo, if the account has one. */
  photoUrl?: string;
  /** Width and height in pixels (default 44). */
  size?: number;
}

/**
 * A round profile picture. It shows the photo when there is one and falls back to a circle with
 * the first letter of the name (or a plain circle) when there is no photo or it fails to load, so
 * the layout never shows a broken image.
 *
 * The picture is decorative: the name is always shown in text beside it, so it has an empty
 * `alt`. `referrerPolicy="no-referrer"` stops the page address from being sent to Google when the
 * photo is fetched, and Google's image servers accept requests sent that way.
 *
 * @param props - See {@link UserAvatarProps}.
 * @returns The avatar.
 */
export function UserAvatar({ name, photoUrl, size = 44 }: UserAvatarProps) {
  // A photo that fails once is not retried on every render.
  const [failed, setFailed] = useState(false);
  const dimension = { width: size, height: size };
  if (photoUrl && !failed) {
    return (
      <img
        src={photoUrl}
        alt=""
        referrerPolicy="no-referrer"
        draggable={false}
        onError={() => setFailed(true)}
        style={dimension}
        className="shrink-0 rounded-full bg-night-2 object-cover"
      />
    );
  }
  const initial = name?.trim().charAt(0).toUpperCase() ?? "";
  return (
    <span
      aria-hidden="true"
      style={{ ...dimension, fontSize: size * 0.45 }}
      className="grid shrink-0 place-items-center rounded-full bg-night-2 font-display font-black leading-none text-paper"
    >
      {initial}
    </span>
  );
}
