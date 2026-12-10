FROM node:20-alpine

WORKDIR /app
COPY server.js ./
COPY web/ ./web/

ENV PORT=80
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/health >/dev/null || exit 1

CMD ["node", "server.js"]
