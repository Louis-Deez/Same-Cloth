"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { searchPublicProfiles } from "@/lib/supabase/searchPublicProfiles";
import { searchPublicGroups } from "@/lib/supabase/searchPublicGroups";

type SearchResults = Awaited<ReturnType<typeof searchPublicProfiles>>;
type GroupResults = Awaited<ReturnType<typeof searchPublicGroups>>;

export function UserSearch() {
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>([]);
  const [groupResults, setGroupResults] = useState<GroupResults>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setResults([]);
    setGroupResults([]);
    setError(null);
    setIsOpen(Boolean(value.trim()));
    setLoading(Boolean(value.trim()));
  };

  const reset = () => {
    setQuery("");
    setResults([]);
    setGroupResults([]);
    setError(null);
    setLoading(false);
    setIsOpen(false);
    setExpanded(false);
  };

  useEffect(() => {
    if (!query.trim()) return;

    let active = true;

    const timer = setTimeout(() => {
      Promise.all([searchPublicProfiles(query), searchPublicGroups(query)])
        .then(([profiles, groups]) => {
          if (!active) return;
          setResults(profiles);
          setGroupResults(groups);
        })
        .catch((cause: unknown) => {
          if (active) setError(cause instanceof Error ? cause.message : "Search failed.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-label="Search"
        className="text-muted hover:text-foreground cursor-pointer"
      >
        <MagnifyingGlassIcon className="size-5" />
      </button>
    );
  }

  return (
    <div className="relative">
      <label className="sr-only" htmlFor="user-search">
        Search users by handle
      </label>
      <input
        id="user-search"
        autoFocus
        value={query}
        onChange={(e) => handleQueryChange(e.target.value)}
        onFocus={() => setIsOpen(true)}
        onBlur={() => {
          if (!query.trim()) setExpanded(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") reset();
        }}
        placeholder="Search users..."
        autoComplete="off"
        className="w-64 rounded-xl border px-3 py-2"
      />

      {isOpen && query.trim() && (
        <div
          className="bg-surface absolute right-0 z-50 mt-1 max-h-80 w-80 overflow-y-auto rounded-xl border shadow-lg"
          onMouseLeave={() => setIsOpen(false)}
        >
          {loading && <p className="p-3">Searching...</p>}
          {error && (
            <p className="p-3" role="alert">
              {error}
            </p>
          )}
          {!loading && !error && results.length === 0 && groupResults.length === 0 && (
            <p className="p-3">No users or groups found.</p>
          )}

          {!loading &&
            !error &&
            results.map((profile) =>
              profile.handle ? (
                <Link
                  key={profile.user_id}
                  href={`/profile/${encodeURIComponent(profile.handle)}`}
                  className="block p-3 hover:bg-black/5"
                  onClick={reset}
                >
                  @{profile.handle}
                  {profile.display_name && ` · ${profile.display_name}`}
                </Link>
              ) : null,
            )}

          {!loading &&
            !error &&
            groupResults.map((group) => (
              <Link
                key={group.group_id}
                href={`/groups?search=${encodeURIComponent(group.name)}`}
                className="block p-3 hover:bg-black/5"
                onClick={reset}
              >
                {group.name}
              </Link>
            ))}
        </div>
      )}
    </div>
  );
}