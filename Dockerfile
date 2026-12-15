# One image = API + built frontend (single-server mode). Needs a MongoDB (MONGO_URI).
FROM node:22-alpine AS build
WORKDIR /app
COPY frontend/package*.json frontend/
RUN npm --prefix frontend ci
COPY frontend frontend
RUN npm --prefix frontend run build

FROM node:22-alpine
ENV NODE_ENV=production PORT=5000
WORKDIR /app
COPY backend/package*.json backend/
RUN npm --prefix backend ci --omit=dev
COPY backend backend
COPY --from=build /app/frontend/dist frontend/dist
USER node
EXPOSE 5000
HEALTHCHECK CMD wget -qO- http://127.0.0.1:5000/api/health || exit 1
CMD ["node", "backend/src/server.js"]
