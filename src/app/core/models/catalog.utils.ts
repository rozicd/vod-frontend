import { CatalogEntry } from './catalog.model';

/** Renditions aren't guaranteed to be ordered; returns the largest. */
export function bestResolution(entry: CatalogEntry): string {
  const sorted = [...entry.renditions].sort((a, b) => parseInt(b.resolution) - parseInt(a.resolution));
  return sorted[0]?.resolution ?? '';
}

/** One-line subtitle for a catalog entry (status text or resolutions + tags). */
export function entryMeta(entry: CatalogEntry): string {
  if (entry.availability_status === 'processing') {
    return 'Processing';
  }
  if (entry.availability_status === 'failed') {
    return 'Transcoding failed';
  }
  return [entry.renditions.map((r) => r.resolution).join(' · '), entry.tags.slice(0, 2).join(', ')]
    .filter((part) => part)
    .join(' · ');
}
