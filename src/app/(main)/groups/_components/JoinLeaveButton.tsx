"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthProvider";
import { Button } from "@/components/Button";
import { joinGroup } from "@/lib/supabase/joinGroup";
import { leaveGroup } from "@/lib/supabase/leaveGroup";
import { loadGroupMembers } from "@/lib/supabase/loadGroupMembers";

interface JoinLeaveButtonProps {
  groupId: string;
  onChange?: () => void;
}

/**
 * @param groupId - the group this button joins or leaves
 * @param onChange - function to call after the user joins or leaves
 */

export const JoinLeaveButton = ({ groupId, onChange }: JoinLeaveButtonProps) => {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id ?? null;

  // null until the members are loaded
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [isMember, setIsMember] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    loadGroupMembers(groupId).then((result) => {
      if (cancelled) return;
      if (result.error) {
        console.error("Could not load the group members:", result.error);
        setError("Could not check if you are in this group.");
        return;
      }
      setMemberCount(result.members.length);
      setIsMember(result.members.some((member) => member.userId === userId));
    });

    return () => {
      cancelled = true;
    };
  }, [groupId, userId]);

  const handleClick = async () => {
    if (busy || memberCount === null) return;

    setBusy(true);
    setError("");

    // the last person leaving deletes the group
    const wasLastMember = isMember && memberCount === 1;
    const result = isMember ? await leaveGroup(groupId) : await joinGroup(groupId);

    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }

    if (wasLastMember) {
      router.push("/groups");
      return;
    }

    // update the button right away
    setIsMember(!isMember);
    setMemberCount(memberCount + (isMember ? -1 : 1));
    onChange?.();
  };

  const label = busy ? (isMember ? "Leaving..." : "Joining...") : isMember ? "Leave group" : "Join group";

  return (
    <div className="flex shrink-0 flex-col items-end gap-y-1">
      <Button
        primary={!isMember}
        label={label}
        className="px-6!"
        disabled={busy || memberCount === null}
        onClick={handleClick}
      />
      {error && (
        <p role="alert" className="text-danger! text-xs opacity-100!">
          {error}
        </p>
      )}
    </div>
  );
};
