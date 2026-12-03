// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { JoinerGate, JoinerGateSkeleton } from "@/components/joiners/JoinerGate";
import { PageGuide } from "@/components/tour/PageGuide";
import { PageHeader } from "@/components/ui/SectionTitle";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { KVK_JOINERS_TOUR } from "@/lib/kvk/tours/joiners";

/** The interface strings this page and its components use; tests/architecture/page-strings.test.ts keeps the list right. */
const PAGE_STRINGS = ["checklist", "common", "joiners", "kvk", "leaders", "retro", "tour.*", "tour.joiners", "tour.kvk"];

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary(await rootLocale(), PAGE_STRINGS);
  return { title: dict["joiners.title"] };
}

/**
 * The joiner survey: before a battle players say when they can join rallies,
 * with which troops and which joiner heroes, behind the same password as the
 * battle plan. The header is part of the static shell; the gate (cookie check,
 * the open survey, the form) streams in behind Suspense.
 */
export default async function JoinersPage() {
  const locale = await rootLocale();
  const dict = await getDictionary(locale, PAGE_STRINGS);

  return (
    <div>
      <PageHeader icon="🤝" title={dict["joiners.title"]} subtitle={dict["joiners.subtitle"]} guide={<PageGuide tour={KVK_JOINERS_TOUR} dict={dict} />} />
      <Suspense fallback={<JoinerGateSkeleton />}>
        <JoinerGate dict={dict} locale={locale} />
      </Suspense>
    </div>
  );
}
