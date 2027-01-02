FROM node:26-slim AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# npm ci ran nuxt prepare before the pages and nuxt.config.ts were available.
RUN npm run postinstall && npm test && npm run build


FROM node:26-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

COPY --from=build --chown=node:node /app/.output ./.output

USER node

EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]
