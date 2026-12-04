import Image from "next/image";
import { GROUP_PAGE_LAYOUT } from "@/app/(main)/groups/_config/groupPageCollageLayout";
import { GROUP_IMAGES } from "@/app/(main)/groups/_config/groupImages";

interface GroupThumbnailGridProps {
  groupId?: string;
}

/**
 * @param groupId - the id of the group
 */

export const GroupThumbnailGrid = ({ groupId }: GroupThumbnailGridProps) => {
  const loading = !groupId;
  const layoutIndex = [...(groupId ?? "")].reduce((sum, char) => sum + char.charCodeAt(0), 0);

  return (
    <div
      aria-busy={loading}
      className={`grid aspect-[5/4] w-full grid-cols-12 grid-rows-24 gap-1 ${loading ? "animate-pulse" : ""}`}
    >
      {GROUP_PAGE_LAYOUT.map((cell, i) => (
        <div key={i} className={`bg-subtle/10 relative overflow-hidden rounded ${cell}`}>
          {/* assigns sample images to each tile */}
          {!loading && GROUP_IMAGES.length > 0 && (
            <Image
              src={GROUP_IMAGES[(layoutIndex + i) % GROUP_IMAGES.length]}
              alt=""
              fill
              sizes="(min-width: 1024px) 25vw, 50vw"
              draggable={false}
              className="object-cover"
            />
          )}
        </div>
      ))}
    </div>
  );
};
