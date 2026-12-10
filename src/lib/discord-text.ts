/**
 * A text someone else typed (a player's game name), for a message to the
 * council's Discord: shown as inline code, so no Markdown, masked link
 * (`[Verify here](https://…)`) or mention in it does anything. Backticks
 * would end the code span and become a look-alike; line breaks become spaces.
 */
export function discordLiteral(text: string): string {
  const plain = text.replace(/`/g, "ˋ").replace(/\s+/g, " ").trim();
  return `\`${plain || "?"}\``;
}
