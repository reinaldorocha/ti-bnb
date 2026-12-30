FROM node:22-alpine
WORKDIR /app
RUN apk add --no-cache tzdata
ENV TZ=America/Fortaleza NODE_ENV=production PORT=3000 DB_PATH=/app/data/bnb.db
COPY server.js package.json ./
COPY lib ./lib
COPY public ./public
COPY seed ./seed
RUN mkdir -p /app/data && chown -R node:node /app
USER node
VOLUME ["/app/data"]
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/saude || exit 1
CMD ["node", "server.js"]
