import { kvkNumber, recapSource, RECAP_SOURCE_MAX } from "@/lib/kvk/record/recap";
import { BODY_MAX, TITLE_MAX } from "./content-forms";
import { boolField, type FieldErrors, type FormResult, textField } from "./forms";
import { noImagesProblem } from "./site-forms";

/**
 * The season recap form of the admin area (pure, unit-tested): which KvK it
 * belongs to, a title, the text as Markdown (no images: the prune doesn't
 * look at this table), an optional source link and the Draft switch.
 */

export interface RecapInput {
  number: number;
  title: string;
  bodySource: string;
  sourceUrl: string;
  published: boolean;
}

export function parseRecapForm(fd: FormData): FormResult<RecapInput> {
  const errors: FieldErrors = {};
  const number = kvkNumber(textField(fd, "number"));
  if (!number) errors.number = "Pick the KvK this recap belongs to.";
  const title = textField(fd, "title");
  if (!title) errors.title = "Give the recap a title, such as “KvK season 24”.";
  else if (title.length > TITLE_MAX) errors.title = `Keep the title under ${TITLE_MAX} characters.`;
  const bodySource = textField(fd, "bodySource").replace(/\r\n?/g, "\n");
  if (!bodySource) errors.bodySource = "Paste the recap.";
  else if (bodySource.length > BODY_MAX) errors.bodySource = `Keep the text under ${BODY_MAX.toLocaleString("en-US")} characters.`;
  else {
    const images = noImagesProblem(bodySource);
    if (images) errors.bodySource = "Images can't go in a recap; describe the numbers in the text.";
  }
  const source = recapSource(textField(fd, "sourceUrl"));
  if (source === undefined) errors.sourceUrl = `A link starting with https://, at most ${RECAP_SOURCE_MAX} characters, or leave it empty.`;
  if (Object.keys(errors).length > 0 || !number) return { ok: false, errors };
  return { ok: true, value: { number, title, bodySource, sourceUrl: source ?? "", published: boolField(fd, "published") } };
}
