# syntax=docker/dockerfile:1

# ---- build the Angular app ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
RUN --mount=type=cache,target=/root/.npm npm install --no-audit --no-fund
COPY . .
RUN npx ng build --configuration production

# ---- serve with nginx (also proxies /api to the backend) ----
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/personalized-todo/browser /usr/share/nginx/html
EXPOSE 80
