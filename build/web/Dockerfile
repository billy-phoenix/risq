# Stage 1: Build Stage
FROM node:alpine AS build

RUN apk add --no-cache \
    python3 \
    py3-pip \
    make \
    g++ \
    bash

WORKDIR /app

COPY /web/package*.json ./
RUN npm install --production --force

RUN npm install @rollup/rollup-linux-arm64-musl --force
RUN npm install tailwindcss@latest @tailwindcss/postcss@latest lightningcss@latest --force

COPY /web .
RUN npm run build

# Stage 2: Production Stage
FROM nginx:alpine

RUN apk add --no-cache bash

# Copy Nginx configuration
COPY /build/nginx/nginx.conf /etc/nginx/nginx.conf
COPY /build/nginx/default.conf /etc/nginx/conf.d/default.conf

# Copy the built Angular app
COPY --from=build /app/dist/web /usr/share/nginx/html

# Copy SSL certificates
COPY /build/certs /etc/nginx/ssl

# Expose port 443 for HTTPS
EXPOSE 443

# Start Nginx with SSL
CMD ["nginx", "-g", "daemon off;", "-c", "/etc/nginx/nginx.conf"]
