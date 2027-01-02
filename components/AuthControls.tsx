import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getMyIdentity } from "@/lib/profile";
import { Avatar } from "./Avatar";
import { SignInButton } from "./SignInButton";
import { SignOutButton } from "./SignOutButton";

export async function AuthControls() {
  const user = await getCurrentUser();

  if (!user) {
    return <SignInButton />;
  }

  const me = await getMyIdentity(user.id);

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/me"
        title="My reviews"
        className="flex min-w-0 items-center gap-2 rounded-full py-1 pl-1 pr-1 text-base font-medium text-zinc-700 transition-colors hover:bg-zinc-900/5 hover:text-zinc-900 lg:pr-3"
      >
        <Avatar avatar={me?.avatar} size={32} />
        {/* Picture only until lg: the name would squeeze the header search. */}
        <span className="hidden max-w-[11rem] truncate text-sm font-semibold lg:inline">
          {me?.username ?? "My reviews"}
        </span>
        <span className="sr-only lg:hidden">My reviews</span>
      </Link>
      <SignOutButton />
    </div>
  );
}
