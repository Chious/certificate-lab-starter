FROM node:22-alpine AS build
WORKDIR /app
COPY site/package*.json ./site/
WORKDIR /app/site
RUN if [ -f package-lock.json ]; then npm ci; else npm install --no-audit --no-fund; fi
COPY site/ ./
COPY docs/ /app/docs/
RUN npm run build
FROM nginx:1.28-alpine
COPY portal/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/site/dist/ /usr/share/nginx/html/
