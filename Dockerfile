FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 3333

CMD ["sh", "-c", "node ace migration:run && node ace db:seed --files=database/seeders/gateway_seeder.ts && node ace db:seed --files=database/seeders/user_seeder.ts && npm run dev"]
