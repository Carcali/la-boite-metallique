/**
 * Whether the current page belongs to a navigation entry: its path is one of
 * the entry's sections, or below one ("/people/12/edit" is in "/people").
 */
export function isInSection(pathname: string, sections: readonly string[]) {
  return sections.some(
    (section) => pathname === section || pathname.startsWith(`${section}/`),
  );
}
