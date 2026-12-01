FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app
RUN chown node:node /app

COPY --chown=node:node package*.json ./
USER node
RUN npm ci --omit=dev

COPY --chown=node:node index.js ./
COPY --chown=node:node DB ./DB
COPY --chown=node:node src ./src
COPY --chown=node:node scripts ./scripts

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health', {signal: AbortSignal.timeout(3000)}).then(response => { process.exitCode = response.ok ? 0 : 1 }).catch(() => { process.exitCode = 1 })"]

CMD ["node", "index.js"]
