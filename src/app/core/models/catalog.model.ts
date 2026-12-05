// Mirrors catalog-service's schemas.py, trimmed to the fields this app
// reads. Deliberately duplicated, not shared — separate repos/services,
// same reasoning delivery-service uses for its own copy of these shapes.
export interface RenditionRef {
  resolution: string;
}

export type AvailabilityStatus = 'processing' | 'ready' | 'failed';

export interface CatalogEntry {
  upload_id: string;
  title: string;
  description: string | null;
  tags: string[];
  availability_status: AvailabilityStatus;
  renditions: RenditionRef[];
}

export interface CatalogListResponse {
  items: CatalogEntry[];
  next_cursor: string | null;
}
