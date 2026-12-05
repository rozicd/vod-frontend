FROM node:22-slim AS build
WORKDIR /app

# Separate dependency install from app code for better layer caching.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx ng build

# Static SPA with client-side routing (needs the index.html fallback in
# nginx.conf), no SSR.
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html

EXPOSE 80
