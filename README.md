# ISZY Admin（用户权限中心）

基于 Nuxt 4、Nuxt UI v4、Pinia 与 `@zvonimirsun/iszy-nuxt-auth-layer` 构建的 ISZY 用户权限中心后台管理应用。

## 核心功能

- **认证与共享会话**：接入 `@zvonimirsun/iszy-nuxt-auth-layer`，复用登录/登出/OAuth/SSO、Redis Session、Token 自动刷新与后端 API 代理。同域应用共享会话，非管理员用户仅在页面路由层返回 403，不销毁已有会话。
- **用户管理**：分页浏览、全库按用户名检索、权限详情抽屉（含角色/用户组/生效权限点/三方绑定）、新建用户、编辑资料、管理员直接设置新密码、激活/禁用、分配角色与用户组、删除用户。
- **角色管理**：角色列表、内置/默认标记、新建/编辑/删除、角色授权（绑定权限点）、绑定用户组与用户。
- **用户组管理**：树形层级展示、新增顶级/子级用户组（父级下拉防环）、编辑/删除、绑定角色与成员。
- **权限管理**：权限点按资源前缀自动分组筛选、引用角色聚合展示、新建/编辑/删除、反向绑定角色。
- **个人账号与安全**：复用认证层 `AccountSecurityPanel`，支持当前管理员资料维护、密码修改、三方绑定和登录设备管理。

## 开发命令

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm lint
pnpm build
```

## 环境变量

复制 `.env.example` 为 `.env` 并填入运行环境配置（API 地址、Redis 与共享 Session Cookie 选项）。
