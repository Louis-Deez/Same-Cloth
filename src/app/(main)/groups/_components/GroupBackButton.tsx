import Link from "next/link";
import { ArrowLeftIcon } from "@radix-ui/react-icons";


 // arrow button that goes back to the groups page, sits to the left of the group title based on the sketch

export const GroupBackButton = () => {
  return (
    <Link
      href="/groups"
      aria-label="Back to groups"
      draggable={false}
      className="hover:border-accent flex shrink-0 items-center justify-center rounded-full border p-2 transition-colors"
    >
      <ArrowLeftIcon className="size-5" />
    </Link>
  );
};
