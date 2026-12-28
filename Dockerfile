# دلّة — single-container build: Express API + built React storefront
FROM node:20-alpine AS web
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev --no-audit --no-fund
COPY server/ ./server/
COPY --from=web /app/web/dist ./web/dist
ENV PORT=7860
EXPOSE 7860
CMD ["node", "server/src/server.js"]
