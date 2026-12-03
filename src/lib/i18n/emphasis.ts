/**
 * Key words of an interface string: `**…**` marks the words a page draws
 * stronger. Pure; a text whose markers were lost or left unpaired (a machine
 * translation) reads as plain text, never with stray asterisks.
 */
export interface TextPart {
  text: string;
  strong: boolean;
}

export function emphasisParts(text: string): TextPart[] {
  const pieces = text.split("**");
  // Pairs of markers give an odd number of pieces; anything else is shown plain.
  if (pieces.length % 2 === 0) return [{ text: pieces.join(""), strong: false }];
  return pieces.map((piece, index) => ({ text: piece, strong: index % 2 === 1 })).filter((part) => part.text !== "");
}
