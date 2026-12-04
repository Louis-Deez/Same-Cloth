"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { GroupBackButton } from "@/app/(main)/groups/_components/GroupBackButton";
import { GroupThumbnailGrid } from "@/app/(main)/groups/_components/GroupThumbnailGrid";
import { JoinLeaveButton } from "@/app/(main)/groups/_components/JoinLeaveButton";
import { type GroupData, placeholderGroups } from "@/models/groups/data";
import { loadGroup } from "@/lib/supabase/loadGroup";
import { loadOptionValues } from "@/lib/supabase/loadOptionValues";
import { loadSelectedOptionIds } from "@/lib/supabase/loadSelectedOptionIds";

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
  const [interests, setInterests] = useState<{
    userId: string;
    optionValues: Map<number, string>;
    selectedOptionIds: number[];
  } | null>(null);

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

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    Promise.all([loadOptionValues(), loadSelectedOptionIds(userId)]).then(([options, picks]) => {
      if (cancelled) return;
      if (options.error) console.error("Could not load the group hashtags:", options.error);
      if (picks.error) console.error("Could not load your picks:", picks.error);
      setInterests({ userId, optionValues: options.optionValues, selectedOptionIds: picks.optionIds });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const reloadGroup = () => {
    loadGroup(id).then((result) => {
      if (result.error) console.error("Could not load the group:", result.error);
      setLoaded({ groupId: id, group: result.group });
    });
  };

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

  const data = interests?.userId === user.id ? interests : null;
  const selectedIds = new Set(data?.selectedOptionIds);
  const sharedCount = (group?.criteriaOptionIds ?? []).filter((id) => selectedIds.has(id)).length;
  const memberCount = group?.memberCount;
  const tags = (group?.criteriaOptionIds ?? []).flatMap((id) => {
    const value = data?.optionValues.get(id);
    return value ? [{ id, label: value.replaceAll("_", "") }] : [];
  });

  return (
    <div className="grid min-h-screen w-full grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-3 gap-y-1 p-4 lg:px-8">
      <GroupBackButton />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 title={group?.name} className="min-w-0 truncate">
          {group?.name ?? "Loading group"}
        </h2>
        <div className="flex shrink-0 items-center gap-x-4">
          {memberCount !== undefined && (
            <p className="text-sm">
              {memberCount} {memberCount === 1 ? "member" : "members"}
            </p>
          )}
          {/* placeholder groups*/}
          {group && !placeholder && <JoinLeaveButton groupId={group.id} onChange={reloadGroup} />}
        </div>
      </div>
      {/* the text details tags, description, members go here */}
      <div className="col-start-2 flex min-h-6 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-x-4">
            {tags.map((tag) => (
              <span key={tag.id} className="text-sm">
                #{tag.label}
              </span>
            ))}
          </div>
        )}
        {sharedCount > 0 && (
          <span className="text-accent-solid ml-auto shrink-0 rounded-full px-3 py-1 text-xs font-medium">
            You share {sharedCount} {sharedCount === 1 ? "interest" : "interests"} with this community
          </span>
        )}
      </div>
      {group?.description && <p className="col-start-2 text-sm">{group.description}</p>}
      <div className="col-start-2 mt-3">
        <GroupThumbnailGrid groupId={group?.id} />
      </div>
    </div>
  );
}
