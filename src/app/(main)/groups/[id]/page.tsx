"use client";


import { GroupHub } from "@/app/(main)/groups/_components/GroupHub";

/**
 * @component - standalone group page.
 *
 */

export default async function GroupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <GroupHub key={id} groupId={id} />;
}