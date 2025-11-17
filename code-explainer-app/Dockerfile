# Étape 1 : Build
FROM node:22-bullseye AS build
WORKDIR /app

# Copie seulement package.json et package-lock.json / yarn.lock
COPY package*.json ./
COPY tailwind.config.js ./
COPY vite.config.ts ./
# Installe les dépendances
RUN npm install

# Copie le reste du projet
COPY . .

# Build production
RUN npm run build

# Étape 2 : Serveur Nginx
FROM nginx:stable-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
