FROM node:22-slim

WORKDIR /srv/app
COPY deploy/fly/server.mjs ./server.mjs

WORKDIR /srv/site
COPY index.html favicon.svg icons.svg hero.png hero.webp engine.png engine.webp ./
COPY assets/ ./assets/
COPY dead-signal/ ./dead-signal/

ENV NODE_ENV=production PORT=8080 SITE_DIR=/srv/site

EXPOSE 8080
USER node
CMD ["node", "/srv/app/server.mjs"]
