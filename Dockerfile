FROM node:24-alpine AS client
WORKDIR /client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client ./
RUN npm run build

FROM node:24-alpine
ENV NODE_ENV=production CLIENT_DIST=/app/public
WORKDIR /app
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/src ./src
COPY --from=client /client/dist ./public
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT:-4000}/api/health"
CMD ["sh", "-c", "node src/setup.js && exec node src/index.js"]
