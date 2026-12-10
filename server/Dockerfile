FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY public ./public
COPY data/scenariusze.json ./data/scenariusze.json
ENV PORT=3000 DB_PATH=/app/data/tajniak.db NODE_ENV=production
EXPOSE 3000
CMD ["node", "--experimental-sqlite", "--no-warnings", "src/server.js"]
