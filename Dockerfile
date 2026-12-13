FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_DATA_SOURCE=local
ARG VITE_FRAPPE_URL=
ARG VITE_FRAPPE_API_KEY=
ARG VITE_FRAPPE_API_SECRET=
ENV VITE_DATA_SOURCE=$VITE_DATA_SOURCE \
    VITE_FRAPPE_URL=$VITE_FRAPPE_URL \
    VITE_FRAPPE_API_KEY=$VITE_FRAPPE_API_KEY \
    VITE_FRAPPE_API_SECRET=$VITE_FRAPPE_API_SECRET
RUN npm run build

FROM nginx:1.28-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
