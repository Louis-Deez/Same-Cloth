import { createClient } from "@/lib/supabase/client";

export interface GroupPost {
  post_id: string;
  user_id: string;
  caption: string | null;
  created_at: string;
  imageUrl: string | null;
  author: {
    handle: string | null;
    display_name: string | null;
    profile_picture_url: string | null;
  } | null;
  likeCount: number;
  commentCount: number;
  likedByCurrentUser: boolean;
}

interface InteractionCount {
  post_id: string;
  like_count: number | string;
  comment_count: number | string;
}

function isInteractionCount(value: unknown): value is InteractionCount {
  if (typeof value !== "object" || value === null) return false;

  const row = value as Record<string, unknown>;
  return (
    typeof row.post_id === "string" &&
    (typeof row.like_count === "number" || typeof row.like_count === "string") &&
    (typeof row.comment_count === "number" || typeof row.comment_count === "string")
  );
}

export async function loadGroupPosts(
  groupId: string,
  currentUserId: string,
): Promise<GroupPost[]> {
  const supabase = createClient();
  const since = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

  const { data: posts, error: postsError } = await supabase
    .from("post")
    .select("post_id, user_id, caption, created_at, community_group_post!inner(group_id)")
    .eq("community_group_post.group_id", groupId)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(50);

  if (postsError) throw postsError;
  if (!posts?.length) return [];

  const postIds = posts.map((post) => post.post_id);
  const authorIds = [...new Set(posts.map((post) => post.user_id))];

  const [imagesResult, authorsResult, countsResult, ownLikesResult] = await Promise.all([
    supabase
      .from("post_image")
      .select("post_id, storage_path, display_order")
      .in("post_id", postIds)
      .order("display_order", { ascending: true }),

    supabase
      .from("public_profile")
      .select("user_id, handle, display_name, profile_picture_url")
      .in("user_id", authorIds),

    supabase.rpc("get_community_group_post_interaction_counts", {
      p_group_id: groupId,
      p_post_ids: postIds,
    }),

    supabase
      .from("community_group_like")
      .select("post_id")
      .eq("group_id", groupId)
      .eq("user_id", currentUserId)
      .in("post_id", postIds),
  ]);

  if (imagesResult.error) throw imagesResult.error;
  if (authorsResult.error) throw authorsResult.error;
  if (countsResult.error) throw countsResult.error;
  if (ownLikesResult.error) throw ownLikesResult.error;

  if (!Array.isArray(countsResult.data) || !countsResult.data.every(isInteractionCount)) {
    throw new Error("The group interaction counts response was invalid.");
  }

  const firstImageByPost = new Map<string, string>();
  for (const image of imagesResult.data ?? []) {
    if (!firstImageByPost.has(image.post_id)) {
      firstImageByPost.set(image.post_id, image.storage_path);
    }
  }

  const signedUrlEntries = await Promise.all(
    [...firstImageByPost].map(async ([postId, storagePath]) => {
      const { data, error } = await supabase.storage
        .from("post-images")
        .createSignedUrl(storagePath, 60 * 60);

      if (error) throw error;
      return [postId, data.signedUrl] as const;
    }),
  );

  const signedUrlByPost = new Map(signedUrlEntries);
  const authorById = new Map(
    (authorsResult.data ?? []).map((author) => [author.user_id, author]),
  );
  const countsByPostId = new Map(
    countsResult.data.map((count) => [count.post_id, count]),
  );
  const likedPostIds = new Set((ownLikesResult.data ?? []).map((like) => like.post_id));

  return posts.map((post) => {
    const counts = countsByPostId.get(post.post_id);

    return {
      post_id: post.post_id,
      user_id: post.user_id,
      caption: post.caption,
      created_at: post.created_at,
      imageUrl: signedUrlByPost.get(post.post_id) ?? null,
      author: authorById.get(post.user_id) ?? null,
      likeCount: Number(counts?.like_count ?? 0),
      commentCount: Number(counts?.comment_count ?? 0),
      likedByCurrentUser: likedPostIds.has(post.post_id),
    };
  });
}