import { getCollection, type CollectionEntry } from 'astro:content';

/** Prefix a path with the site's base (needed if you deploy under /repo-name). */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}

/** "More on GitHub" → "more-on-github", used to name click events. */
export function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function readingTime(body = ''): string {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 220))} min`;
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// A post can go live from 14:00 UTC on its date (6am Pacific, 7am in summer), just
// before the day's first rebuild. Without this, the date would begin at midnight UTC,
// which is the afternoon before in California.
const PUBLISH_HOUR_UTC = 14;
const isPublished = (date: Date) => date.valueOf() + PUBLISH_HOUR_UTC * 60 * 60 * 1000 <= Date.now();

/**
 * All published posts, newest first.
 * Posts dated in the future stay hidden until a build runs after 6am Pacific that day
 * (the deploy workflow rebuilds twice a day). `npm run dev` shows them so you can preview.
 */
export async function getPosts(): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection(
    'blog',
    ({ data }) => !data.draft && (import.meta.env.DEV || isPublished(data.date)),
  );
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}
