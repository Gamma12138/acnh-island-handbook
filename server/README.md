# `@acnh/api` 契约骨架

这是动森岛屿手册后续轻量后端的接口骨架，只用于固化契约，**不是生产实现**。

- 数据只存在内存里，进程重启即丢失。
- 没有接入前端，也没有进入 Docker 部署。
- 没有账号、登录或鉴权；只设计为内网/同源使用。
- 测试和接口形状对应 `VUE-MIGRATION-PLAN.md` 第 6 节；M7 会把 store 换成 SQLite，保持 API 不变。

## 开发

在仓库根目录：

```sh
pnpm install
pnpm dev:api          # http://127.0.0.1:3000
pnpm test:api
```

也可以直接在本包目录执行 `pnpm --filter @acnh/api start`。

## 端点

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | `{ ok: true }` |
| GET | `/api/state` | 四个域的当前快照 |
| GET | `/api/state/:domain` | 单个域；`museum` / `islanders` / `songs` / `birthday` |
| PUT | `/api/state/:domain` | `{ baseRevision, data }`；版本不符返回 409 |

- `revision` 是服务端同步计数，从 0 开始；与存档自身的 `version` 字段无关。
- 请求体上限 256 KiB，只接受 JSON 对象。
- 所有 `/api/*` 响应带 `Cache-Control: no-store`。
