import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { twoFactorOk } from "@/lib/twofa";
import { listMyReviews } from "@/lib/reviews";
import { getMyIdentity } from "@/lib/profile";
import { avatarFor } from "@/lib/avatars";
import { Avatar } from "@/components/Avatar";
import { ClaimNameButton } from "@/components/ClaimNameButton";
import { DeleteAccountButton } from "@/components/DeleteAccountButton";
import { isDbDegraded } from "@/lib/db-safe";
import { MyReviewCard } from "@/components/MyReviewCard";
import { DataUnavailableBanner } from "@/components/DataUnavailableBanner";

export const metadata: Metadata = {
  title: "My reviews",
};

export default async function MePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/me");
  if (!(await twoFactorOk())) redirect("/verify?next=/me");

  const [reviews, me] = await Promise.all([
    listMyReviews(user.id),
    getMyIdentity(user.id),
  ]);
  const degraded = isDbDegraded();
  const animal = avatarFor(me?.avatar);

  return (
    <>
    {degraded && <DataUnavailableBanner />}
    <div className="mx-auto max-w-3xl px-6 py-12">
      {!me && !degraded && (
        <section className="mb-10 flex flex-col gap-4 rounded-lg border border-dashed border-zinc-300 p-6 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-700">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            You don&apos;t have a username yet. Get your random one (and a
            matching animal picture) to show on your reviews.
          </p>
          <ClaimNameButton />
        </section>
      )}

      {me && (
        <section className="mb-10 rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
          {/* Picture above the name on phones, so the name gets the full width. */}
          <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-5">
            <Avatar avatar={me.avatar} size={88} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-western-600 dark:text-western-300">
                Your name on WesternScope
              </p>
              {/* Wrap rather than truncate: on a phone a long name like
                  "GlossySalamander123" was cut off with an ellipsis. */}
              <p className="mt-1 text-xl font-bold tracking-tight wrap-anywhere text-zinc-900 sm:text-2xl dark:text-zinc-50">
                {me.username}
              </p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {animal ? `${animal.species}. ` : ""}Shown on your reviews
                instead of your email.
              </p>
            </div>
          </div>
        </section>
      )}

      <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        My reviews
      </h1>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Signed in as {user.email}. Only you can see this.
      </p>

      <div className="mt-8">
        {reviews.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              You haven&apos;t written any reviews yet.
            </p>
            <Link
              href="/courses"
              className="mt-3 inline-block text-sm font-medium text-western-600 hover:underline dark:text-western-300"
            >
              Browse courses
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <MyReviewCard key={r.id} review={r} />
            ))}
          </ul>
        )}
      </div>

      {!degraded && (
        <section className="mt-16 flex flex-col gap-4 border-t border-zinc-200 pt-8 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-red-700 dark:text-red-400">
              Delete account
            </h2>
            <p className="mt-1 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
              Permanently delete your account, username and reviews. This
              can&apos;t be undone.
            </p>
          </div>
          <DeleteAccountButton
            confirmWord={me?.username ?? "DELETE"}
            reviewCount={reviews.length}
          />
        </section>
      )}
    </div>
    </>
  );
}
