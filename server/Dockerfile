# ModuladorJL API v2 - Node.js
FROM node:20-alpine

WORKDIR /app

# Instalar solo dependencias de producción
COPY package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev

# Copiar solo el código necesario
COPY server.js ./
COPY config/ ./config/
COPY controllers/ ./controllers/
COPY middleware/ ./middleware/
COPY routes/ ./routes/
COPY utils/ ./utils/

# Carpeta de bocetos subidos (montada como volumen en compose)
RUN mkdir -p /app/uploads && chown node:node /app/uploads

# Usuario no-root
USER node

ENV UPLOADS_DIR=/app/uploads

EXPOSE 5000

CMD ["node", "server.js"]
