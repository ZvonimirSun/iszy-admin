<script setup lang="ts">
import type { NuxtError } from '#app'
import { zh_cn } from '@nuxt/ui/locale'

const props = defineProps<{
  error: NuxtError
}>()

const requestReferrer = useRequestHeader('referer') || ''
const clientReferrer = ref('')

const statusCode = computed(() => props.error.statusCode || 500)
const isUnauthorized = computed(() => statusCode.value === 401)
const isForbidden = computed(() => statusCode.value === 403)
const isNotFound = computed(() => statusCode.value === 404)
const returnUrl = computed(() => clientReferrer.value || requestReferrer)

const errorMeta = computed(() => {
  if (isUnauthorized.value) {
    return {
      title: '请先登录',
      description: '当前页面需要登录后访问，请使用管理员账号登录后台。',
      icon: 'i-lucide-lock-keyhole',
      color: 'primary' as const
    }
  }

  if (isForbidden.value) {
    return {
      title: '没有权限访问',
      description: '当前账号已在 ISZY 会话中登录，但没有后台管理权限。你的登录状态已保留，不会影响其他关联应用。',
      icon: 'i-lucide-shield-alert',
      color: 'warning' as const
    }
  }

  if (isNotFound.value) {
    return {
      title: '页面不存在',
      description: '你访问的页面不存在，可能已被移动、删除或地址输入有误。',
      icon: 'i-lucide-file-question',
      color: 'neutral' as const
    }
  }

  if (statusCode.value === 503) {
    return {
      title: '服务暂不可用',
      description: props.error.message || '后台或认证服务暂时不可用，请稍后刷新重试。',
      icon: 'i-lucide-server-cog',
      color: 'error' as const
    }
  }

  return {
    title: props.error.statusMessage || '页面不可用',
    description: props.error.message || '后台服务处理请求时发生异常，请稍后重试。',
    icon: 'i-lucide-circle-alert',
    color: 'error' as const
  }
})

useSeoMeta({
  title: () => errorMeta.value.title,
  description: () => errorMeta.value.description,
  robots: 'noindex,nofollow'
})

useHead({
  htmlAttrs: {
    lang: zh_cn.code
  }
})

onMounted(() => {
  clientReferrer.value = document.referrer
})

function backToReferrer() {
  if (!returnUrl.value) {
    return
  }
  window.location.href = returnUrl.value
}

function clearToHome() {
  clearError({ redirect: '/' })
}

function clearToLogin() {
  clearError({ redirect: '/login' })
}
</script>

<template>
  <UApp :locale="zh_cn">
    <div class="min-h-screen bg-default flex items-center justify-center p-4">
      <UPageCard class="w-full max-w-md text-center">
        <div class="space-y-6">
          <div class="space-y-3">
            <UIcon
              :name="errorMeta.icon"
              class="mx-auto size-10"
              :class="{
                'text-primary': errorMeta.color === 'primary',
                'text-warning': errorMeta.color === 'warning',
                'text-muted': errorMeta.color === 'neutral',
                'text-error': errorMeta.color === 'error'
              }"
            />
            <div class="space-y-1">
              <p class="text-sm font-medium text-muted">
                {{ statusCode }}
              </p>
              <h1 class="text-xl font-semibold text-highlighted">
                {{ errorMeta.title }}
              </h1>
              <p class="text-sm text-muted">
                {{ errorMeta.description }}
              </p>
            </div>
          </div>

          <div class="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <UButton
              v-if="returnUrl"
              label="返回来源页面"
              icon="i-lucide-arrow-left"
              color="neutral"
              variant="outline"
              @click="backToReferrer"
            />
            <UButton
              v-if="isUnauthorized"
              label="去登录"
              icon="i-lucide-log-in"
              @click="clearToLogin"
            />
            <UButton
              v-else-if="isForbidden"
              label="退出并切换账号"
              icon="i-lucide-log-out"
              color="error"
              variant="soft"
              to="/logout"
            />
            <UButton
              v-else
              label="返回工作台"
              icon="i-lucide-layout-dashboard"
              @click="clearToHome"
            />
          </div>

          <p v-if="isForbidden" class="text-xs text-muted">
            提示：退出登录会同时登出同域共享会话的其他 ISZY 应用。
          </p>
        </div>
      </UPageCard>
    </div>
  </UApp>
</template>
