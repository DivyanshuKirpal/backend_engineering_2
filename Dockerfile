# The Orichal server as an image: Node 22 on Alpine Linux. It serves the API and
# the client. docker compose up --build builds it, and CI builds it on every push.

FROM node:22-alpine

WORKDIR /app

# The dependencies first, in their own layer: it is reused from the cache until
# package.json or package-lock.json changes, so a code change rebuilds in seconds
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Then the code. .dockerignore keeps out secrets, run-time data and local files
COPY . .

# The JSON store and the uploaded images live here, writable by the node user
# (a named volume mounted here starts with this owner)
RUN mkdir -p server/data && chown node:node server/data

# Not root: the image's own unprivileged user
USER node

ENV NODE_ENV=production PORT=4000
EXPOSE 4000
CMD ["node", "server/src/server.js"]
