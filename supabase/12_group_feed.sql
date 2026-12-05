CREATE TABLE public.community_group_post (
    group_id UUID NOT NULL REFERENCES public.community_group(group_id) ON DELETE CASCADE,
    post_id UUID NOT NULL REFERENCES public.post(post_id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (group_id, post_id)
);

CREATE INDEX community_group_post_feed_idx
    ON public.community_group_post (group_id, added_at DESC);

ALTER TABLE public.community_group_post ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view group posts"
    ON public.community_group_post
    FOR SELECT TO authenticated
    USING (true);

GRANT SELECT ON public.community_group_post TO authenticated;

CREATE OR REPLACE FUNCTION public.link_new_post_to_author_groups()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    INSERT INTO public.community_group_post (group_id, post_id)
    SELECT group_id, NEW.post_id
    FROM public.community_group_member
    WHERE user_id = NEW.user_id
    ON CONFLICT DO NOTHING;

    RETURN NEW;
END;
$$;

CREATE TRIGGER link_new_post_to_author_groups
AFTER INSERT ON public.post
FOR EACH ROW
EXECUTE FUNCTION public.link_new_post_to_author_groups();


CREATE OR REPLACE FUNCTION public.link_existing_posts_to_new_member_group()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
    INSERT INTO public.community_group_post (group_id, post_id)
    SELECT NEW.group_id, post_id
    FROM public.post
    WHERE user_id = NEW.user_id
    ON CONFLICT DO NOTHING;

    RETURN NEW;
END;
$$;

CREATE TRIGGER link_existing_posts_to_new_member_group
AFTER INSERT ON public.community_group_member
FOR EACH ROW
EXECUTE FUNCTION public.link_existing_posts_to_new_member_group();

INSERT INTO public.community_group_post (group_id, post_id)
SELECT m.group_id, p.post_id
FROM public.community_group_member AS m
JOIN public.post AS p ON p.user_id = m.user_id
ON CONFLICT DO NOTHING;
