import { createClient } from "@/lib/supabase/client";

// This file loads up to 5 photos for each group card, taken from the newest posts in community_group_post.
// Groups with no posts are left out, so their cards show the sample images.

const IMAGES_PER_GROUP = 5;

interface GroupPostRow {
  group_id: string;
  post: { post_image: { storage_path: string; display_order: number }[] | null } | null;
}

export async function loadGroupImages(): Promise<{ imagesByGroup: Map<string, string[]>; error?: string }> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("community_group_post")
    .select("group_id, post(post_image(storage_path, display_order))")
    .order("added_at", { ascending: false });
  if (error) return { imagesByGroup: new Map(), error: error.message };

  const pathsByGroup = new Map<string, string[]>();

  for (const row of (data ?? []) as unknown as GroupPostRow[]) {
    const paths = pathsByGroup.get(row.group_id) ?? [];
    const firstImage = [...(row.post?.post_image ?? [])].sort((a, b) => a.display_order - b.display_order)[0];
    if (!firstImage || paths.length >= IMAGES_PER_GROUP) continue;
    pathsByGroup.set(row.group_id, [...paths, firstImage.storage_path]);
  }

  const allPaths = [...new Set([...pathsByGroup.values()].flat())];
  if (allPaths.length === 0) return { imagesByGroup: new Map() };

  const { data: signed, error: signError } = await supabase.storage
    .from("post-images")
    .createSignedUrls(allPaths, 60 * 60);

  if (signError) return { imagesByGroup: new Map(), error: signError.message };

  const urlByPath = new Map(
    (signed ?? []).flatMap((item) => (item.path && item.signedUrl ? [[item.path, item.signedUrl]] : [])),
  );

  const imagesByGroup = new Map<string, string[]>();

  for (const [groupId, paths] of pathsByGroup) {
    imagesByGroup.set(
      groupId,
      paths.flatMap((path) => {
        const url = urlByPath.get(path);
        return url ? [url] : [];
      }),
    );
  }

  return { imagesByGroup };
}
