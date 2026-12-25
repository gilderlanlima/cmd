FROM node:20-bullseye AS build
WORKDIR /app
COPY package*.json ./
RUN npm install --legacy-peer-deps && npm install --legacy-peer-deps --no-save ajv@8
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
RUN echo 'server { listen 80; location / { root /usr/share/nginx/html; try_files $uri /index.html; } }' > /etc/nginx/conf.d/default.conf
EXPOSE 80
