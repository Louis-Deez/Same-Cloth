import { createClient } from "@/lib/supabase/client";
import type { PostInteractions } from "@/lib/supabase/loadPostInteractions";

export async function loadGroupPostInteractions(
  groupId: string,
  postId: string,
  userId: string,
): Promise<PostInteractions> {
  const supabase = createClient();

  const [likes, ownLike, comments, commentCount] = await Promise.all([
    supabase
      .from("community_group_like")
      .select("post_id", { count: "exact", head: true })
      .eq("group_id", groupId)
      .eq("post_id", postId),

    supabase
      .from("community_group_like")
      .select("post_id")
      .eq("group_id", groupId)
      .eq("post_id", postId)
      .eq("user_id", userId)
      .maybeSingle(),

    supabase
      .from("community_group_comment")
      .select("comment_id, body, created_at, user_id")
      .eq("group_id", groupId)
      .eq("post_id", postId)
      .order("created_at", { ascending: false })
      .limit(100),

    supabase
      .from("community_group_comment")
      .select("comment_id", { count: "exact", head: true })
      .eq("group_id", groupId)
      .eq("post_id", postId),
  ]);

  if (likes.error) throw likes.error;
  if (ownLike.error) throw ownLike.error;
  if (comments.error) throw comments.error;
  if (commentCount.error) throw commentCount.error;

  const rows = comments.data ?? [];
  const userIds = [...new Set(rows.map((row) => row.user_id))];
  const profiles = userIds.length
    ? await supabase
        .from("public_profile")
        .select("user_id, handle, display_name, profile_picture_url")
        .in("user_id", userIds)
    : { data: [], error: null };

  if (profiles.error) throw profiles.error;

  const profilesById = new Map(
    (profiles.data ?? []).map((profile) => [profile.user_id, profile]),
  );

  return {
    likeCount: likes.count ?? 0,
    commentCount: commentCount.count ?? 0,
    likedByCurrentUser: ownLike.data !== null,
    comments: [...rows].reverse().map((row) => ({
      ...row,
      handle: profilesById.get(row.user_id)?.handle ?? null,
      display_name: profilesById.get(row.user_id)?.display_name ?? null,
      profile_picture_url: profilesById.get(row.user_id)?.profile_picture_url ?? null,
    })),
  };
}

export async function setGroupPostLiked(
  groupId: string,
  postId: string,
  userId: string,
  liked: boolean,
): Promise<void> {
  const supabase = createClient();

  const result = liked
    ? await supabase
        .from("community_group_like")
        .insert({ group_id: groupId, post_id: postId, user_id: userId })
    : await supabase
        .from("community_group_like")
        .delete()
        .eq("group_id", groupId)
        .eq("post_id", postId)
        .eq("user_id", userId);

  if (result.error) throw result.error;
}

export async function addGroupPostComment(
  groupId: string,
  postId: string,
  userId: string,
  body: string,
): Promise<void> {
  const trimmedBody = body.trim();

  if (!trimmedBody) throw new Error("Write a comment before posting.");
  if (trimmedBody.length > 2000) {
    throw new Error("Comments must be 2000 characters or fewer.");
  }

  const { error } = await createClient()
    .from("community_group_comment")
    .insert({
      group_id: groupId,
      post_id: postId,
      user_id: userId,
      body: trimmedBody,
    });

  if (error) throw error;
}