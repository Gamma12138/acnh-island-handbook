# syntax=docker/dockerfile:1

# 构建阶段：在 Node 22 中安装依赖并生成 dist/
FROM node:22-bookworm-slim AS build

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN npm install --global pnpm@12.25.1

WORKDIR /app

# 依赖清单单独一层，源码变化时可复用 pnpm 缓存
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/package.json ./server/package.json
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# 运行阶段：只用 nginx 提供静态文件
FROM nginx:1.29-alpine AS runtime

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
