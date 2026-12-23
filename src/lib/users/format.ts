/**
 * Initials shown in the account avatar: the first letter of the first and the
 * last word ("Sylvie K." → "SK", "Jean-Pierre Martin" → "JM"), one letter for
 * a single word, "?" when the name has no letter.
 */
export function getInitials(name: string): string {
  const words = name.match(/\p{L}[\p{L}\p{M}'’-]*/gu) ?? [];
  const [first, ...rest] = words;
  if (first === undefined) return "?";
  const last = rest.at(-1);
  return (firstLetter(first) + firstLetter(last)).toLocaleUpperCase("fr");
}

// Array.from keeps a letter written with two UTF-16 units whole.
function firstLetter(word: string | undefined): string {
  return word === undefined ? "" : (Array.from(word)[0] ?? "");
}
