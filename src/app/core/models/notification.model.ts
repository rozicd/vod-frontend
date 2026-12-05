// Mirrors notification-service's schemas.py — see its CLAUDE.md for why
// "notifying" means persisting a record here, not a real email/push/SMS send.
export interface Notification {
  upload_id: string;
  status: string; // "completed" | "failed" — the transcoding outcome this is about
  message: string;
  created_at: string;
}

export interface NotificationListResponse {
  items: Notification[];
}
