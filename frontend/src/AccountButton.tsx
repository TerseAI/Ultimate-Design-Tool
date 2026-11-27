import { Button } from "@/components/ui/button";
import type { User } from "@design-terse/schemas";

/** Shows who's signed in and opens their account page, from the bottom-left corner. */
export default function AccountButton({ user }: { user: User }) {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
  return (
    <Button asChild variant="outline" size="lg" className="fixed bottom-4 left-4 max-w-64 rounded-full ps-1 max-sm:h-11">
      <a href="/account" aria-label={`Account: ${name}`}>
        {user.profilePictureUrl ? (
          <img src={user.profilePictureUrl} alt="" width={24} height={24} className="size-6 rounded-full" />
        ) : (
          <span aria-hidden className="grid size-6 place-items-center rounded-full bg-muted text-xs font-medium">
            {name[0].toUpperCase()}
          </span>
        )}
        <span className="truncate" translate="no">
          {name}
        </span>
      </a>
    </Button>
  );
}
