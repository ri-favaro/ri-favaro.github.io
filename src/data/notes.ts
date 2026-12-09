export interface NoteEntryLike {
  data: {
    noteSlug: string;
    lang: 'pt' | 'en';
    publishedAt: string;
  };
}

export interface GroupedNote<T extends NoteEntryLike> {
  slug: string;
  publishedAt: string;
  pt?: T;
  en?: T;
}

export function groupNotesBySlug<T extends NoteEntryLike>(entries: readonly T[]): GroupedNote<T>[] {
  const grouped = new Map<string, GroupedNote<T>>();

  for (const entry of entries) {
    const current = grouped.get(entry.data.noteSlug) ?? {
      slug: entry.data.noteSlug,
      publishedAt: entry.data.publishedAt,
    };
    if (entry.data.lang === 'pt') current.pt = entry;
    if (entry.data.lang === 'en') current.en = entry;
    grouped.set(entry.data.noteSlug, current);
  }

  return Array.from(grouped.values()).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
