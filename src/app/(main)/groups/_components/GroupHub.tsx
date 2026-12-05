"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "@/components/Button";
import { formatDate } from "@/components/misc/date/formatDate";
import { useCreatePost } from "@/app/(main)/profile/_components/CreatePostProvider";
import { GroupBackButton } from "@/app/(main)/groups/_components/GroupBackButton";
import { JoinLeaveButton } from "@/app/(main)/groups/_components/JoinLeaveButton";
import { loadGroup } from "@/lib/supabase/loadGroup";
import { loadGroupMembers, type GroupMember } from "@/lib/supabase/loadGroupMembers";
import { loadGroupPosts, type GroupPost } from "@/lib/supabase/loadGroupPosts";
import type { GroupData } from "@/models/groups/data";
import { PostDialog } from "@/app/(main)/profile/_components/PostDialog";

interface LoadedHub {
  groupId: string;
  userId: string;
  refreshKey: number;
  group: GroupData | null;
  members: GroupMember[];
  posts: GroupPost[];
  error: string | null;
}

export function GroupHub({ groupId }: { groupId: string }) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { open: openCreatePost, postsVersion } = useCreatePost();
  const [refreshKey, setRefreshKey] = useState(0);
  const [loaded, setLoaded] = useState<LoadedHub | null>(null);
  const userId = user?.id ?? null;
  const [selectedPost, setSelectedPost] = useState<GroupPost | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    Promise.all([
      loadGroup(groupId),
      loadGroupMembers(groupId),
      loadGroupPosts(groupId, userId),
    ])
      .then(([groupResult, memberResult, posts]) => {
        if (cancelled) return;

        if (groupResult.error || memberResult.error) {
          setLoaded({
            groupId,
            userId,
            refreshKey,
            group: null,
            members: [],
            posts: [],
            error: groupResult.error ?? memberResult.error ?? "Could not load this group.",
          });
          return;
        }

        setLoaded({
          groupId,
          userId,
          refreshKey,
          group: groupResult.group,
          members: memberResult.members,
          posts,
          error: null,
        });
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setLoaded({
            groupId,
            userId,
            refreshKey,
            group: null,
            members: [],
            posts: [],
            error: cause instanceof Error ? cause.message : "Could not load this group.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [groupId, userId, refreshKey, postsVersion]);

  if (authLoading || !user || !userId) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  const current = loaded?.groupId === groupId
    && loaded.userId === userId
    && loaded.refreshKey === refreshKey
    && loaded.error === null
    ? loaded
    : null;

  if (!current) {
    const currentError =
      loaded?.groupId === groupId && loaded.userId === userId
        ? loaded.error
        : null;

    if (currentError) {
      return (
        <div className="flex min-h-screen flex-col gap-4 p-6">
          <GroupBackButton />
          <p role="alert">{currentError}</p>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading group...</p>
      </div>
    );
  }

  if (!current.group) {
    return (
      <div className="flex min-h-screen flex-col gap-4 p-6">
        <GroupBackButton />
        <p>Group not found.</p>
      </div>
    );
  }

  const isMember = current.members.some((member) => member.userId === userId);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 p-4 lg:px-8">
      <header className="flex items-start gap-4">
        <GroupBackButton />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl font-semibold">{current.group.name}</h1>
            <div className="flex items-center gap-4">
              <span>
                {current.members.length}{" "}
                {current.members.length === 1 ? "member" : "members"}
              </span>
              <JoinLeaveButton
                groupId={groupId}
                onChange={() => setRefreshKey((key) => key + 1)}
              />
            </div>
          </div>
          {current.group.description && (
            <p className="mt-3">{current.group.description}</p>
          )}
        </div>
      </header>

      <section aria-labelledby="group-members-heading">
        <h2 id="group-members-heading" className="mb-3 text-xl font-semibold">
          Members
        </h2>
        {current.members.length === 0 ? (
          <p>No members yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-4">
            {current.members.map((member) => (
              <li key={member.userId} className="flex items-center gap-2">
                <Image
                  src={member.profilePictureUrl ?? "/images/default_pfp.svg"}
                  alt=""
                  width={36}
                  height={36}
                  unoptimized
                  className="size-9 rounded-full object-cover"
                />
                {member.handle ? (
                  <Link
                    href={`/profile/${encodeURIComponent(member.handle)}`}
                    className="hover:underline"
                  >
                    @{member.handle}
                  </Link>
                ) : (
                  <span>{member.displayName ?? "Member"}</span>
                )}
                {member.role === "owner" && <span className="text-sm">(Host)</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="group-feed-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-4">
          <h2 id="group-feed-heading" className="text-xl font-semibold">
            Recent posts
          </h2>
          {isMember && (
            <Button
              label="Create post"
              primary
              onClick={openCreatePost}
            />
          )}
        </div>

        {!isMember && (
          <p className="mb-4">Join this group to create posts and participate.</p>
        )}

        {current.posts.length === 0 ? (
          <p>No posts from the last few days.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {current.posts.map((post) => (
              <li key={post.post_id} className="rounded-xl border p-4">
                <div className="mb-3 flex items-center justify-between gap-4">
                  <Link
                    href={
                      post.author?.handle
                        ? `/profile/${encodeURIComponent(post.author.handle)}`
                        : "/profile"
                    }
                    className="font-medium hover:underline"
                  >
                    {post.author?.handle
                      ? `@${post.author.handle}`
                      : "Member"}
                  </Link>
                  <time dateTime={post.created_at} className="text-sm">
                    {formatDate(post.created_at)}
                  </time>
                </div>

                {post.imageUrl && (
                  <Image
                    src={post.imageUrl}
                    alt={post.caption ?? "Group post"}
                    width={900}
                    height={900}
                    unoptimized
                    className="mb-3 max-h-[32rem] w-full rounded-lg object-contain"
                  />
                )}

                {post.caption && <p className="whitespace-pre-wrap">{post.caption}</p>}

                <div className="mt-3 flex items-center justify-between text-sm">
                    <span>{post.likeCount} likes · {post.commentCount} comments</span>
                    <button
                        type="button"
                        className="underline"
                        onClick={() => setSelectedPost(post)}
                    >
                        View post
                    </button>
                    </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <PostDialog
        key={`${groupId}-${selectedPost?.post_id ?? "closed"}`}
        post={selectedPost}
        groupId={groupId}
        enableInteractions
        canInteract={isMember}
        onClose={() => setSelectedPost(null)}
        onChanged={() => {
          setSelectedPost(null);
          setRefreshKey((key) => key + 1);
        }}
        onInteractionsChanged={(postId, counts) => {
          setLoaded((current) => {
            if (!current || current.groupId !== groupId) return current;

            return {
              ...current,
              posts: current.posts.map((post) =>
                post.post_id === postId ? { ...post, ...counts } : post,
              ),
            };
          });
        }}
      />
    </main>
  );
}