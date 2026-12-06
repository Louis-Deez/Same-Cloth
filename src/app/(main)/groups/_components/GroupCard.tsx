import Image from "next/image";
import { GroupData } from "@/models/groups/data";
import { COLLAGE_LAYOUTS } from "@/app/(main)/groups/_config/groupCollageLayouts";
import { GROUP_IMAGES } from "@/app/(main)/groups/_config/groupImages";

interface GroupCardProps {
  group?: GroupData;
  optionValues?: ReadonlyMap<number, string>;
  images?: readonly string[];
}

/**
 * @param group - The group to display. Leave it out to show the loading version of the card
 * @param optionValues - option_id -> option_value from answer_option, used to turn criteriaOptionIds into hashtags
 * @param images - The group's post photos, placed in the collage before any sample images
 */

export const GroupCard = ({ group, optionValues, images }: GroupCardProps) => {
  const loading = !group;
  const bubble = loading ? "select-none scale-y-75 rounded bg-black/5 text-transparent" : "";
  const sharedCount = group?.matchedOptionIds?.length ?? 0;
  const layoutIndex = [...(group?.id ?? "")].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const layout = loading
    ? ["col-start-1 col-span-12 row-start-1 row-span-12"]
    : COLLAGE_LAYOUTS[layoutIndex % COLLAGE_LAYOUTS.length];
  const tags = loading
    ? Array.from({ length: 4 }, (_, i) => ({ id: i, label: "loading" }))
    : (group.criteriaOptionIds ?? []).flatMap((id) => {
        const value = optionValues?.get(id);
        return value ? [{ id, label: value.replaceAll("_", "") }] : [];
      });

  return (
    <div
      aria-busy={loading}
      className={`flex flex-col gap-y-4 rounded-2xl border p-4 transition-colors sm:p-5 ${loading ? "animate-pulse" : "hover:border-accent"}`}
    >
      <div className="flex flex-col gap-y-1">
        <div className="flex items-start justify-between gap-x-4">
          <h3 title={group?.name} className={`min-w-0 truncate text-2xl lg:text-3xl ${bubble}`}>
            {group?.name ?? "Loading group"}
          </h3>
          {(loading || group.memberCount !== undefined) && (
            <p className={`mt-1 shrink-0 text-sm ${bubble}`}>{group?.memberCount ?? "00"} members</p>
          )}
        </div>
        <div className="flex min-h-6 items-center justify-between gap-x-4">
          {tags.length > 0 && (
            <div className="flex h-5 min-w-0 flex-1 flex-wrap gap-x-4 overflow-hidden">
              {tags.map((tag) => (
                <span key={tag.id} className={`text-sm ${loading ? bubble : ""}`}>
                  #{tag.label}
                </span>
              ))}
            </div>
          )}
          {sharedCount > 0 && (
            <span className="text-accent-solid ml-auto shrink-0 rounded-full px-3 py-1 text-xs font-medium">
              You share {sharedCount} {sharedCount === 1 ? "interest" : "interests"} with this community
            </span>
          )}
        </div>
        {/* the description only shows for groups that have one */}
        <p className="line-clamp-2 min-h-10 text-sm">{group?.description}</p>
      </div>
      <div className="grid aspect-[12/5] grid-cols-12 grid-rows-12 gap-1">
        {layout.map((cell, i) => {
          const postImage = images?.[i];
          const src = postImage ?? GROUP_IMAGES[(layoutIndex + i) % GROUP_IMAGES.length];

          return (
            <div key={i} className={`bg-subtle/10 relative overflow-hidden rounded ${cell}`}>
              {/* assigns sample images to each group */}
              {!loading && src && (
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  unoptimized={postImage !== undefined}
                  draggable={false}
                  className="object-cover"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
