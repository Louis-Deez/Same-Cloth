import { loadGroup } from "@/lib/supabase/loadGroup";
import type { GroupData } from "@/models/groups/data";
import { createClient } from "@/lib/supabase/client";

export async function loadJoinedGroups(userId: string): Promise<GroupData[]> {
  const { data: memberships, error } = await createClient()
    .from("community_group_member")
    .select("group_id")
    .eq("user_id", userId);

  if (error) throw error;

  const groupIds = [...new Set((memberships ?? []).map(({ group_id }) => group_id))];

  const results = await Promise.all(groupIds.map((groupId) => loadGroup(groupId)));

  return results.map((result) => {
    if (result.error) throw new Error(result.error);
    if (!result.group) throw new Error("A joined group could not be found.");
    return result.group;
  });
}