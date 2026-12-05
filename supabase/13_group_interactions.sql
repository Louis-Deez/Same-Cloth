-- Group-scoped likes. A user can like a post once per group.
CREATE TABLE IF NOT EXISTS public.community_group_like (
    group_id   UUID NOT NULL,
    post_id    UUID NOT NULL,
    user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (group_id, post_id, user_id),
    FOREIGN KEY (group_id, post_id)
        REFERENCES public.community_group_post(group_id, post_id)
        ON DELETE CASCADE
);

-- Group-scoped comments.
CREATE TABLE IF NOT EXISTS public.community_group_comment (
    comment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id   UUID NOT NULL,
    post_id    UUID NOT NULL,
    user_id    UUID NOT NULL REFERENCES public.public_profile(user_id) ON DELETE CASCADE,
    body       TEXT NOT NULL CHECK (char_length(BTRIM(body)) BETWEEN 1 AND 2000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (group_id, post_id)
        REFERENCES public.community_group_post(group_id, post_id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS community_group_comment_feed_idx
    ON public.community_group_comment (group_id, post_id, created_at DESC);

ALTER TABLE public.community_group_like ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_group_comment ENABLE ROW LEVEL SECURITY;

-- Signed-in users can read group interactions.
DROP POLICY IF EXISTS "Authenticated users can view group likes"
    ON public.community_group_like;
CREATE POLICY "Authenticated users can view group likes"
    ON public.community_group_like
    FOR SELECT TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Authenticated users can view group comments"
    ON public.community_group_comment;
CREATE POLICY "Authenticated users can view group comments"
    ON public.community_group_comment
    FOR SELECT TO authenticated
    USING (true);

-- Only members may like, and only as themselves.
DROP POLICY IF EXISTS "Group members can like posts"
    ON public.community_group_like;
CREATE POLICY "Group members can like posts"
    ON public.community_group_like
    FOR INSERT TO authenticated
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND EXISTS (
            SELECT 1
            FROM public.community_group_member AS member
            WHERE member.group_id = community_group_like.group_id
              AND member.user_id = (SELECT auth.uid())
        )
    );

-- Users may remove their own like while they are still members.
DROP POLICY IF EXISTS "Members can remove their own group likes"
    ON public.community_group_like;
CREATE POLICY "Members can remove their own group likes"
    ON public.community_group_like
    FOR DELETE TO authenticated
    USING (
        user_id = (SELECT auth.uid())
        AND EXISTS (
            SELECT 1
            FROM public.community_group_member AS member
            WHERE member.group_id = community_group_like.group_id
              AND member.user_id = (SELECT auth.uid())
        )
    );

-- Only members may comment, and only as themselves.
DROP POLICY IF EXISTS "Group members can comment"
    ON public.community_group_comment;
CREATE POLICY "Group members can comment"
    ON public.community_group_comment
    FOR INSERT TO authenticated
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND EXISTS (
            SELECT 1
            FROM public.community_group_member AS member
            WHERE member.group_id = community_group_comment.group_id
              AND member.user_id = (SELECT auth.uid())
        )
    );

-- Authors may edit their own comments while they remain group members.
DROP POLICY IF EXISTS "Members can edit their own group comments"
    ON public.community_group_comment;
CREATE POLICY "Members can edit their own group comments"
    ON public.community_group_comment
    FOR UPDATE TO authenticated
    USING (
        user_id = (SELECT auth.uid())
        AND EXISTS (
            SELECT 1
            FROM public.community_group_member AS member
            WHERE member.group_id = community_group_comment.group_id
              AND member.user_id = (SELECT auth.uid())
        )
    )
    WITH CHECK (
        user_id = (SELECT auth.uid())
        AND EXISTS (
            SELECT 1
            FROM public.community_group_member AS member
            WHERE member.group_id = community_group_comment.group_id
              AND member.user_id = (SELECT auth.uid())
        )
    );

-- Authors may delete their own comments while they remain group members.
DROP POLICY IF EXISTS "Members can delete their own group comments"
    ON public.community_group_comment;
CREATE POLICY "Members can delete their own group comments"
    ON public.community_group_comment
    FOR DELETE TO authenticated
    USING (
        user_id = (SELECT auth.uid())
        AND EXISTS (
            SELECT 1
            FROM public.community_group_member AS member
            WHERE member.group_id = community_group_comment.group_id
              AND member.user_id = (SELECT auth.uid())
        )
    );

GRANT SELECT, INSERT, DELETE
    ON public.community_group_like TO authenticated;

GRANT SELECT, INSERT, DELETE
    ON public.community_group_comment TO authenticated;
GRANT UPDATE (body)
    ON public.community_group_comment TO authenticated;

    CREATE OR REPLACE FUNCTION public.get_community_group_post_interaction_counts(
    p_group_id UUID,
    p_post_ids UUID[]
)
RETURNS TABLE (
    post_id UUID,
    like_count BIGINT,
    comment_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
    SELECT
        requested.post_id,
        (
            SELECT COUNT(*)
            FROM public.community_group_like AS likes
            WHERE likes.group_id = p_group_id
              AND likes.post_id = requested.post_id
        ) AS like_count,
        (
            SELECT COUNT(*)
            FROM public.community_group_comment AS comments
            WHERE comments.group_id = p_group_id
              AND comments.post_id = requested.post_id
        ) AS comment_count
    FROM (
        SELECT DISTINCT unnest(COALESCE(p_post_ids, ARRAY[]::UUID[])) AS post_id
    ) AS requested
    WHERE EXISTS (
        SELECT 1
        FROM public.community_group_post AS group_post
        WHERE group_post.group_id = p_group_id
          AND group_post.post_id = requested.post_id
    );
$$;

REVOKE ALL ON FUNCTION public.get_community_group_post_interaction_counts(UUID, UUID[])
    FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_community_group_post_interaction_counts(UUID, UUID[])
    TO authenticated;