import Image from "next/image";
import { avatarFor, avatarSrc } from "@/lib/avatars";

/** A round frog/reptile profile picture. Falls back to a plain circle. */
export function Avatar({
  avatar,
  size = 32,
  className = "",
}: {
  avatar: string | null | undefined;
  size?: number;
  className?: string;
}) {
  const a = avatarFor(avatar);
  const box = `shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/15 ${className}`;
  if (!a) {
    return (
      <span
        aria-hidden
        style={{ width: size, height: size }}
        className={`${box} inline-block bg-gradient-to-br from-western-300 to-western-600`}
      />
    );
  }
  return (
    <Image
      src={avatarSrc(a.key)}
      alt=""
      width={size}
      height={size}
      unoptimized
      className={`${box} object-cover`}
    />
  );
}
