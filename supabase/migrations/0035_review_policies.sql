-- 0035: tighter public read rules (the review of 26 Nov 2026, findings 29 and 35).
--
-- 1. A published rule of a hidden topic and a published alliance section of an
--    unpublished guide were readable with the public key, although the site
--    never shows them: the policies now ask for a published parent too.
-- 2. The "public read images" policy on storage.objects let anyone with the
--    public key LIST the image bucket, so images of drafts and hidden texts
--    could be found. The bucket is public: files are served by their address
--    without any policy, and the site lists and deletes with the service role.
--
-- Additive and safe with the previous deploy: the site reads only what these
-- policies still allow. Idempotent.

drop policy if exists "public read rules" on public.rules;
create policy "public read rules" on public.rules
  for select to anon, authenticated
  using (published and exists (select 1 from public.rule_topics t where t.id = topic_id and t.published));

drop policy if exists "public read guide sections" on public.guide_sections;
create policy "public read guide sections" on public.guide_sections
  for select to anon, authenticated
  using (published and exists (select 1 from public.guides g where g.id = guide_id and g.published));

drop policy if exists "public read images" on storage.objects;
