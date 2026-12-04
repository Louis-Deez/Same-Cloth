import { createClient } from "@/lib/supabase/client";
import { GroupData } from "@/models/groups/data";

interface GroupRow {
  group_id: string;
  name: string;
  description: string | null;
  community_group_criteria: { option_id: number }[] | null;
  community_group_member: { count: number }[] | null;
}

// loads one group by its id with its member count, group is null when it does not exist
export async function loadGroup(groupId: string): Promise<{ group: GroupData | null; error?: string }> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("community_group")
    .select("group_id, name, description, community_group_criteria(option_id), community_group_member(count)")
    .eq("group_id", groupId)
    .maybeSingle();
  if (error) return { group: null, error: error.message };
  if (!data) return { group: null };

  const row = data as unknown as GroupRow;

  return {
    group: {
      id: row.group_id,
      name: row.name,
      description: row.description ?? undefined,
      criteriaOptionIds: (row.community_group_criteria ?? []).map((criteria) => criteria.option_id),
      memberCount: row.community_group_member?.[0]?.count ?? 0,
    },
  };
}
