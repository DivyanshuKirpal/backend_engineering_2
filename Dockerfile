# The Orichal server as an image: Node 22 on Alpine Linux. It serves the API and
# the client's build. docker compose up --build builds it, and CI builds it on
# every push. Two stages: the first builds the client with Vite, which needs
# the dev dependencies; the second is the server with only what it needs to
# run, plus the build from the first.

# ---- Stage 1: build the client ----
FROM node:22-alpine AS build
WORKDIR /app

# The dev dependencies are installed only to build: no test database, no browsers
ENV MONGOMS_DISABLE_POSTINSTALL=1 PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- Stage 2: the server ----
FROM node:22-alpine
WORKDIR /app

# The dependencies first, in their own layer: it is reused from the cache until
# package.json or package-lock.json changes, so a code change rebuilds in seconds
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Then the code (the server also reads the client's rules and seed data), and
# the client's build from the first stage. .dockerignore keeps out secrets,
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
