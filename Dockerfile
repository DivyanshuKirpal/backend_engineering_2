# The Orichal images, built from one file in three stages. docker compose up
# --build builds the two it runs, and CI builds both on every push.
#   build   builds the client with Vite, which needs the dev dependencies
#   nginx   the gateway (F8): Nginx with the client's build, in front of the API
#   api     the server with only what it needs to run (the last stage, so a
#           plain docker build . makes this one)

# ---- Stage 1: build the client ----
FROM node:22-alpine AS build
WORKDIR /app

# The dev dependencies are installed only to build: no test database, no browsers
ENV MONGOMS_DISABLE_POSTINSTALL=1 PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- Stage 2: the gateway ----
FROM nginx:1.27-alpine AS nginx
COPY infra/nginx/nginx.conf /etc/nginx/nginx.conf
COPY infra/nginx/security-headers.conf /etc/nginx/security-headers.conf
# The client's build, which Nginx serves itself; it passes the API on to api:4000
COPY --from=build /app/client/dist /usr/share/nginx/html

# ---- Stage 3: the server ----
FROM node:22-alpine AS api
WORKDIR /app

# The dependencies first, in their own layer: it is reused from the cache until
# package.json or package-lock.json changes, so a code change rebuilds in seconds
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Then the code (the server also reads the client's rules and seed data), and
# the client's build from the first stage, so the image can serve the client on
# its own too (docker run without Nginx). .dockerignore keeps out secrets,
# run-time data and local files
COPY . .
COPY --from=build /app/client/dist client/dist

# The JSON store and the uploaded images live here, writable by the node user
# (a named volume mounted here starts with this owner)
RUN mkdir -p server/data && chown node:node server/data

# Not root: the image's own unprivileged user
USER node

ENV NODE_ENV=production PORT=4000
EXPOSE 4000
CMD ["node", "server/src/server.js"]
