# ISZY Admin 重构版开发约定

## 项目定位

- 本项目为 ISZY 体系的**用户权限中心**（RBAC 管理后台），基于官方 Nuxt UI Dashboard 模板搭建。
- 通过 `extends: ['@zvonimirsun/iszy-nuxt-auth-layer']` 复用登录/登出/SSO 页面、用户 Store、`AccountSecurityPanel`、Redis Session 中间件与 `/api/[...]` 代理。

## 会话与鉴权约束

- 会话与 `iszy-tools-next` 等同域应用共享，**禁止**在服务端阻止非管理员写入 session 或因 403 自动销毁 session。
- 页面访问控制在 `app/middleware/auth.global.ts` 完成：未登录跳转 `/login`，已登录但无管理员角色时仅在页面层抛出 403。
- 后端管理接口的权限校验由 `iszy-api` 负责，前端不重复拦截代理请求。

## 目录组织

- `app/composables/useRbacApi.ts`：统一封装 RBAC 接口调用与 `ResultDto` 校验。
- `app/utils/api.ts`、`app/utils/rbac.ts`、`app/utils/navigation.ts`：错误处理、RBAC 模型/树形工具与导航单一配置。
- `app/components/{common,users,roles,groups,permissions}/`：按领域拆分的弹窗、抽屉与复用组件。
- `app/pages/`：`index.vue`、`users.vue`、`roles.vue`、`groups.vue`、`permissions.vue`、`account.vue`、`settings.vue`。

## 常用验证命令

```bash
pnpm typecheck
pnpm lint
```
