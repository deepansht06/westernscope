import type { Metadata } from "next";
import { AVATARS } from "@/lib/avatars";
import { Avatar } from "@/components/Avatar";

export const metadata: Metadata = {
  title: "Photo credits",
  description: "Credits for the frog and reptile photos used as profile pictures.",
};

export default function CreditsPage() {
  const sorted = [...AVATARS].sort((a, b) => a.species.localeCompare(b.species));
  return (
    <div className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        Photo credits
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
        Profile pictures on WesternScope are photos of real frogs, salamanders
        and reptiles, shared by photographers on{" "}
        <a
          href="https://www.inaturalist.org/"
          className="font-medium text-western-600 hover:underline dark:text-western-300"
        >
          iNaturalist
        </a>{" "}
        and{" "}
        <a
          href="https://commons.wikimedia.org/"
          className="font-medium text-western-600 hover:underline dark:text-western-300"
        >
          Wikimedia Commons
        </a>{" "}
        and used under the licences below. We cropped and resized them; crops of
        CC BY-SA photos are shared under the same licence. Thank you to every
        photographer.
      </p>

      <ul className="mt-8 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((a) => (
          <li key={a.key} className="flex items-start gap-3">
            <Avatar avatar={a.key} size={44} />
            <div className="min-w-0 text-sm">
              <p className="font-semibold text-zinc-900 dark:text-zinc-50">
                {a.species}
              </p>
              <p className="text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                <a href={a.source} className="hover:underline">
                  Photo
                </a>{" "}
                by {a.author},{" "}
                {a.licenseUrl ? (
                  <a href={a.licenseUrl} className="hover:underline">
                    {a.license}
                  </a>
                ) : (
                  a.license
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
