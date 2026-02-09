FROM node:24-alpine

RUN apk add --no-cache curl bash tzdata

ENV TZ=America/Sao_Paulo
ENV NPM_CONFIG_LOGLEVEL=warn

RUN npm install -g pm2@6.0.14
RUN corepack enable && corepack prepare yarn@4.12.0 --activate

WORKDIR /app

COPY . .

CMD ["sh", "-c", "yarn install && pm2-runtime start index.js --name monitorping"]
