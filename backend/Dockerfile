FROM node:20-bullseye
WORKDIR /app
COPY package*.json ./
RUN npm install --legacy-peer-deps
COPY . .
RUN npm run build
# Partes do sistema procuram o ffmpeg em /usr/bin (envio de imagens e audios)
RUN ln -sf /app/node_modules/ffmpeg-static/ffmpeg /usr/bin/ffmpeg && ffmpeg -version
EXPOSE 8080
CMD ["node", "dist/server.js"]
