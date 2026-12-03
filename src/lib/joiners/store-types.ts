// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import type { HeroAnswers, JoinerResponse, SurveySettingsMap, Troops } from "./survey";

/** An answer as the store holds it: with the hash of the key of the browser that may change it. */
export interface StoredResponse extends JoinerResponse {
  deviceHash: string | null;
}

export interface NewResponse {
  planId: string;
  governorId: string;
  gameName: string;
  allianceTag: string | null;
  verified: boolean;
  power: number | null;
  hours: number[];
  troops: Troops;
  heroes: HeroAnswers;
  note: string;
  locale: string;
  deviceHash: string | null;
}

export type ResponsePatch = Partial<Omit<NewResponse, "planId" | "governorId">>;

/** Storage of the joiner survey. Methods throw on a database problem; the callers decide what the page says. */
export interface JoinerStore {
  settings(): Promise<SurveySettingsMap>;
  saveSettings(value: { plans: SurveySettingsMap }): Promise<void>;
  /** A plan's answers, oldest first. */
  list(planId: string): Promise<StoredResponse[]>;
  count(planId: string): Promise<number>;
  get(id: string): Promise<StoredResponse | null>;
  byGovernor(planId: string, governorId: string): Promise<StoredResponse | null>;
  byDevice(planId: string, deviceHash: string): Promise<StoredResponse[]>;
  /** The new row, or "duplicate" when the plan already has that Governor ID. */
  insert(row: NewResponse): Promise<StoredResponse | "duplicate">;
  /** The row after the change, or null when it is gone. */
  update(id: string, patch: ResponsePatch): Promise<StoredResponse | null>;
  remove(id: string): Promise<boolean>;
  /** Deletes every answer of a plan; how many went. */
  removeAll(planId: string): Promise<number>;
}
