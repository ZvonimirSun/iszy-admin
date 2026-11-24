import { useUserStore } from '##stores/user'

const AUTH_PASSTHROUGH_PATHS = new Set(['/login', '/logout'])

export default defineNuxtRouteMiddleware(async (to) => {
  if (AUTH_PASSTHROUGH_PATHS.has(to.path)) {
    to.meta.layout = 'full'
    return
  }

  if (to.path.startsWith('/sso/')) {
    return
  }

  const userStore = useUserStore()

  try {
    await userStore.pullProfile(false, useRequestFetch())
  } catch {
    throw createError({
      statusCode: 503,
      statusMessage: '认证服务暂不可用',
      message: '无法验证当前登录状态，请稍后刷新重试。'
    })
  }

  if (!userStore.logged) {
    return navigateTo({
      path: '/login',
      query: {
        redirect: to.fullPath
      }
    })
  }

  // 会话与同域其他 ISZY 应用共享，非管理员仅在页面层拒绝访问，不清理已有会话。
  if (!hasAdminAccess(userStore.profile)) {
    throw createError({
      statusCode: 403,
      statusMessage: '没有权限访问',
      message: '当前账号已登录，但仅管理员可以访问用户权限中心。'
    })
  }
})
