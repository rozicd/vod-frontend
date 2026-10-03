// Local-dev only: hardcoded host-mapped ports from vod-infra/docker-compose.yml.
// The browser runs on the host machine, not inside the compose network, so
// these must be the host-mapped ports (8001/8003), never the internal
// "catalog-service"/"delivery-service" hostnames other services use.
export const UPLOAD_BASE_URL = 'http://localhost:8000';
export const CATALOG_BASE_URL = 'http://localhost:8001';
export const DELIVERY_BASE_URL = 'http://localhost:8003';
export const NOTIFICATION_BASE_URL = 'http://localhost:8004';
