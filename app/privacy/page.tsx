import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What WesternScope collects, why, who it's shared with, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

// Keep this page in step with what the code actually stores. If you add a
// table, cookie, tracker or third-party service, update it and the date.
const UPDATED = "January 2, 2027";

const link =
  "font-medium text-western-600 hover:underline dark:text-western-300";
const heading =
  "text-base font-semibold text-zinc-900 dark:text-zinc-50";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
        Last updated {UPDATED}
      </p>

      <div className="mt-8 space-y-8 text-base leading-7 text-zinc-800 dark:text-zinc-200">
        <section>
          <p>
            WesternScope (westernscope.com) is a course review site for Western
            University. This page explains what we collect, why, and what you can do about
            it. The short version: we keep only what&rsquo;s needed to run your
            account and show reviews, your reviews are shown under a random
            username instead of your real name, we don&rsquo;t run ads or
            trackers, and we never sell your data.
          </p>
        </section>

        <section>
          <h2 className={heading}>What we collect</h2>
          <ul className="mt-2 list-disc space-y-2 pl-6">
            <li>
              <strong>Your account.</strong> Your email address and a password
              (stored only as a secure hash, never in readable form). If you
              sign in with Google, we receive your email address, name and
              profile picture from Google. We use only the email address.
            </li>
            <li>
              <strong>Your reviews.</strong> What you write and the ratings you
              give, the course, an optional professor, and when you posted or
              edited it. Reviews are linked to your account so you can edit or
              delete them, but they are shown to others without your name or
              email.
            </li>
            <li>
              <strong>Your username and picture.</strong> We give every
              account a random username (like &ldquo;SneakyAxolotl482&rdquo;)
              and a matching animal photo. They&rsquo;re shown publicly on
              your reviews, so anyone can see which reviews were written by
              the same username. They&rsquo;re picked at random when you sign
              up, not based on your email or anything about you.
            </li>
            <li>
              <strong>Sign-in codes.</strong> When we email you a sign-in or
              password reset code, we store a scrambled (hashed) copy of it to
              check what you type. Codes expire within minutes.
            </li>
            <li>
              <strong>Remembered devices.</strong> If you tick &ldquo;Remember
              this device&rdquo;, we store a random token for that browser
              (hashed), a rough label such as &ldquo;Chrome on Windows&rdquo;,
              and when it was last used, so we can skip the code next time.
            </li>
            <li>
              <strong>Likes and dislikes.</strong> If you like or dislike a
              review, we save your vote with your account so it counts once and
              you can change it. Other people see only the totals, never who
              voted.
            </li>
            <li>
              <strong>Reports.</strong> If you flag a review, we&rsquo;re emailed
              that review, the reason you picked and anything you add. You
              don&rsquo;t need an account, and we don&rsquo;t record who sent
              it.
            </li>
            <li>
              <strong>Basic server logs.</strong> Our hosting providers keep
              short-lived technical logs (such as IP address and browser type)
              to keep the site running and secure.
            </li>
          </ul>
        </section>

        <section>
          <h2 className={heading}>Cookies</h2>
          <p className="mt-2">
            We use only cookies the site needs to work: one that keeps you
            signed in, and one that remembers a trusted device if you ask us
            to. There are no advertising, analytics or tracking cookies, so
            there is nothing to opt out of.
          </p>
        </section>

        <section>
          <h2 className={heading}>How we use it</h2>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>To create your account and sign you in securely.</li>
            <li>To email you sign-in and password reset codes.</li>
            <li>To show your reviews and let you edit or delete them.</li>
            <li>To look into reviews people report.</li>
            <li>To prevent spam, abuse and duplicate reviews.</li>
          </ul>
          <p className="mt-2">
            We don&rsquo;t send marketing email, sell data, or use it for
            advertising.
          </p>
        </section>

        <section>
          <h2 className={heading}>Who we share it with</h2>
          <p className="mt-2">
            Only the services that run the site, and only what they need:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>
              <strong>Supabase</strong>: database and accounts.
            </li>
            <li>
              <strong>Vercel</strong>: hosts the website.
            </li>
            <li>
              <strong>Resend</strong>: sends our emails.
            </li>
            <li>
              <strong>Google</strong>: only if you choose to sign in with
              Google.
            </li>
            <li>
              <strong>Cloudflare</strong>: domain name service.
            </li>
          </ul>
          <p className="mt-2">
            These providers may store data outside Canada, including in the
            United States. We may also disclose information if required by
            law.
          </p>
        </section>

        <section>
          <h2 className={heading}>How long we keep it</h2>
          <p className="mt-2">
            We keep your account and reviews until you delete them or delete
            your account. Sign-in codes stop working once used or after 10
            minutes, and remembered devices expire if unused for about a
            year; used and expired ones are deleted automatically every night.
            Deleting your account removes all of it.
          </p>
        </section>

        <section>
          <h2 className={heading}>Your choices</h2>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            <li>
              Edit or delete any of your reviews anytime from{" "}
              <Link href="/me" className={link}>
                My reviews
              </Link>
              .
            </li>
            <li>
              Delete your account and everything linked to it (your username
              and all your reviews) yourself, at the bottom of{" "}
              <Link href="/me" className={link}>
                My reviews
              </Link>
              . It happens right away and can&rsquo;t be undone.
            </li>
            <li>
              Ask for a copy of your data or a correction, or have us delete
              your account for you, by emailing{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
                {CONTACT_EMAIL}
              </a>
              . We&rsquo;ll act on it within 30 days.
            </li>
          </ul>
        </section>

        <section>
          <h2 className={heading}>Security</h2>
          <p className="mt-2">
            Passwords, sign-in codes and device tokens are stored only as
            hashes, all traffic is encrypted (HTTPS), and new browsers need an
            emailed code to sign in. No system is perfectly secure, but if we
            ever learn of a breach affecting your data, we&rsquo;ll tell you.
          </p>
        </section>

        <section>
          <h2 className={heading}>Children</h2>
          <p className="mt-2">
            WesternScope is meant for university students and isn&rsquo;t
            directed at children under 13.
          </p>
        </section>

        <section>
          <h2 className={heading}>Changes</h2>
          <p className="mt-2">
            If we change this policy, we&rsquo;ll update the date at the top.
            For big changes, we&rsquo;ll also let account holders know by
            email.
          </p>
        </section>

        <section>
          <h2 className={heading}>Contact</h2>
          <p className="mt-2">
            Questions about your privacy? Email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
              {CONTACT_EMAIL}
            </a>{" "}
            or see the{" "}
            <Link href="/contact" className={link}>
              contact page
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
