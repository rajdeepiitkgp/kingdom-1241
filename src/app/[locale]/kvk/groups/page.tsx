// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { GroupsGate, GroupsGateSkeleton } from "@/components/joiners/GroupsGate";
import { PageGuide } from "@/components/tour/PageGuide";
import { PageHeader } from "@/components/ui/SectionTitle";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { KVK_GROUPS_TOUR } from "@/lib/kvk/tours/groups";

/** The interface strings this page and its components use; tests/architecture/page-strings.test.ts keeps the list right. */
const PAGE_STRINGS = ["checklist", "common", "joiners.groups", "joiners.troop", "kvk", "leaders", "tour.*", "tour.groups", "tour.kvk"];

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await rootLocale(), PAGE_STRINGS);
  return { title: dict["joiners.groups.title"] };
}

/**
 * The battle groups: who joins whose rally or garrison in the coming battle,
 * as the council published them, behind the same password as the battle
 * plan. A page of its own, so the joiner survey stays short. The header is
 * part of the static shell; the gate (cookie check, the groups) streams in
 * behind Suspense.
 */
export default async function GroupsPage() {
  const locale = await rootLocale();
  const dict = await getDictionary(locale, PAGE_STRINGS);

  return (
    <div>
      <PageHeader icon="🛡️" title={dict["joiners.groups.title"]} subtitle={dict["joiners.groups.subtitle"]} guide={<PageGuide tour={KVK_GROUPS_TOUR} dict={dict} />} />
      <Suspense fallback={<GroupsGateSkeleton />}>
        <GroupsGate dict={dict} locale={locale} />
      </Suspense>
    </div>
  );
}
