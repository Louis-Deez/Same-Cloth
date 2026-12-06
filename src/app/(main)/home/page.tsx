"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GroupHub } from "@/app/(main)/groups/_components/GroupHub";
import { GroupCard } from "@/app/(main)/groups/_components/GroupCard";
import { useAuth } from "@/lib/auth/AuthProvider";
import { loadJoinedGroups } from "@/lib/supabase/loadJoinedGroups";
import type { GroupData } from "@/models/groups/data";

interface JoinedGroupsState {
  userId: string;
  groups: GroupData[];
  error: string | null;
}

export default function HomePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const [joinedGroupsState, setJoinedGroupsState] = useState<JoinedGroupsState | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    loadJoinedGroups(userId)
      .then((groups) => {
        if (!cancelled) setJoinedGroupsState({ userId, groups, error: null });
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setJoinedGroupsState({
            userId,
            groups: [],
            error: cause instanceof Error ? cause.message : "Could not load your groups.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (authLoading || !user || !userId) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  const currentState = joinedGroupsState?.userId === userId ? joinedGroupsState : null;

  if (!currentState) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center">
        <p>Loading your groups...</p>
      </div>
    );
  }

  if (currentState.error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <p role="alert">{currentState.error}</p>
      </div>
    );
  }

  if (currentState.groups.length === 0) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
        <h1>You haven’t joined a group yet</h1>
        <Link href="/groups" className="text-accent underline">
          Browse groups
        </Link>
      </main>
    );
  }

  if (currentState.groups.length === 1) {
    return <GroupHub key={currentState.groups[0].id} groupId={currentState.groups[0].id} />;
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl p-4 lg:px-8">
      <h1 className="mb-6 text-3xl font-semibold">Your groups</h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {currentState.groups.map((group) => (
          <Link
            key={group.id}
            href={`/groups/${encodeURIComponent(group.id)}`}
            aria-label={`Open ${group.name}`}
            className="block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <GroupCard group={group} />
          </Link>
        ))}
      </div>
    </main>
  );
}