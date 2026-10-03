FROM node:22-slim AS build
WORKDIR /app

# Separate dependency install from app code for better layer caching.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx ng build

# Static SPA, no client-side routing (--routing=false — a single view) and
# no SSR — plain nginx serving the built files is all this needs.
FROM nginx:1.27-alpine
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html

EXPOSE 80
