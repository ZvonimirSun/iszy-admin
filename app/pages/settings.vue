<script setup lang="ts">
import { useUserStore } from '##stores/user'

const config = usePublicConfig()
const userStore = useUserStore()

const currentRoles = computed(() => {
  return userStore.profile?.roles?.map(role => role.alias || role.name).join('、') || '无'
})

const siteItems = computed(() => [{
  label: '站点名称',
  value: config.title || '未配置'
}, {
  label: '站点描述',
  value: config.description || '未配置'
}, {
  label: '站点地址',
  value: config.url || '未配置'
}, {
  label: '公开 API 地址',
  value: config.apiOrigin || '未配置'
}, {
  label: 'IP 地域服务',
  value: config.geojsOrigin || '未配置'
}])

const assetItems = computed(() => [{
  label: 'Logo',
  value: config.logo || '未配置'
}, {
  label: '分享预览图',
  value: config.image || '未配置'
}, {
  label: '小尺寸 Favicon',
  value: config.favicon?.small || '未配置'
}, {
  label: 'Apple Touch Icon',
  value: config.favicon?.appleTouchIcon || '未配置'
}, {
  label: 'Android Manifest',
  value: config.favicon?.androidManifest || '未配置'
}])
</script>

<template>
  <UDashboardPanel id="settings">
    <template #header>
      <UDashboardNavbar title="系统信息">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <UAlert
          title="会话与权限说明"
          :description="`当前登录角色：${currentRoles}。本后台与同域 ISZY 应用共享登录会话，RBAC 管理接口权限由后端统一校验。`"
          icon="i-lucide-shield-check"
          color="primary"
          variant="subtle"
        />

        <UPageCard
          title="站点与服务配置"
          description="展示当前公开运行时配置，调整请通过环境变量完成。"
          variant="subtle"
          :ui="{ container: 'divide-y divide-default gap-y-0' }"
        >
          <div
            v-for="item in siteItems"
            :key="item.label"
            class="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
          >
            <span class="text-sm text-muted">{{ item.label }}</span>
            <span class="break-all text-sm font-medium text-highlighted sm:text-right">{{ item.value }}</span>
          </div>
        </UPageCard>

        <UPageCard
          title="静态资源配置"
          description="用于站点品牌图标与分享预览的公开配置。"
          variant="subtle"
          :ui="{ container: 'divide-y divide-default gap-y-0' }"
        >
          <div
            v-for="item in assetItems"
            :key="item.label"
            class="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
          >
            <span class="text-sm text-muted">{{ item.label }}</span>
            <span class="break-all text-sm font-medium text-highlighted sm:text-right">{{ item.value }}</span>
          </div>
        </UPageCard>
      </div>
    </template>
  </UDashboardPanel>
</template>
