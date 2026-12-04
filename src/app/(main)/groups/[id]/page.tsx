"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { GroupBackButton } from "@/app/(main)/groups/_components/GroupBackButton";
import { GroupThumbnailGrid } from "@/app/(main)/groups/_components/GroupThumbnailGrid";
import { JoinLeaveButton } from "@/app/(main)/groups/_components/JoinLeaveButton";
import { type GroupData, placeholderGroups } from "@/models/groups/data";
import { loadGroup } from "@/lib/supabase/loadGroup";

/**
 * @component - standalone group page.
 * 
 */

export default function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user, loading } = useAuth();

  // placeholder groups, so they are found in the placeholder list instead
  const placeholder = placeholderGroups.find((group) => group.id === id) ?? null;
  const [loaded, setLoaded] = useState<{ groupId: string; group: GroupData | null } | null>(null);

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId || placeholder) return;
    let cancelled = false;

    loadGroup(id).then((result) => {
      if (cancelled) return;
      if (result.error) console.error("Could not load the group:", result.error);
      setLoaded({ groupId: id, group: result.group });
    });
    return () => {
      cancelled = true;
    };
  }, [id, userId, placeholder]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  const group = placeholder ?? (loaded?.groupId === id ? loaded.group : null);
  const finished = placeholder !== null || loaded?.groupId === id;

  if (finished && !group) {
    return (
      <div className="flex min-h-screen w-full flex-col gap-y-6 p-4 lg:px-8">
        <div className="flex items-center gap-x-4">
          <GroupBackButton />
          <h2>Group not found</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col gap-y-6 p-4 lg:px-8">
      <div className="flex items-center justify-between gap-x-4">
        <div className="flex min-w-0 items-center gap-x-4">
          <GroupBackButton />
          <h2 title={group?.name} className="min-w-0 truncate">
            {group?.name ?? "Loading group"}
          </h2>
        </div>
        {/* placeholder groups*/}
        {group && !placeholder && <JoinLeaveButton groupId={group.id} />}
      </div>
      {/* the text details tags, description, members go here */}
      <GroupThumbnailGrid groupId={group?.id} />
    </div>
  );
}
