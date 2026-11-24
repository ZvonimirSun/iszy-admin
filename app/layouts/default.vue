<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const open = ref(false)
const { title, logo } = usePublicConfig()

useDashboard()

const brandTitle = computed(() => title || 'ISZY 用户权限中心')

const closeSidebar = () => {
  open.value = false
}

const primaryLinks: NavigationMenuItem[] = ADMIN_NAV_ITEMS
  .filter(item => item.group === 'rbac')
  .map(item => ({
    label: item.label,
    icon: item.icon,
    to: item.to,
    onSelect: closeSidebar
  }))

const secondaryLinks: NavigationMenuItem[] = ADMIN_NAV_ITEMS
  .filter(item => item.group === 'system')
  .map(item => ({
    label: item.label,
    icon: item.icon,
    to: item.to,
    onSelect: closeSidebar
  }))

const searchGroups = computed(() => [
  {
    id: 'rbac',
    label: '权限中心',
    items: ADMIN_NAV_ITEMS
      .filter(item => item.group === 'rbac')
      .map(item => ({
        label: item.label,
        icon: item.icon,
        to: item.to
      }))
  },
  {
    id: 'system',
    label: '账号与系统',
    items: ADMIN_NAV_ITEMS
      .filter(item => item.group === 'system')
      .map(item => ({
        label: item.label,
        icon: item.icon,
        to: item.to
      }))
  }
])
</script>

<template>
  <UDashboardGroup unit="rem">
    <UDashboardSidebar
      id="default"
      v-model:open="open"
      collapsible
      resizable
      class="bg-elevated/25"
      :ui="{ footer: 'lg:border-t lg:border-default' }"
    >
      <template #header="{ collapsed }">
        <NuxtLink
          to="/"
          class="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors hover:bg-elevated/60"
          :class="collapsed ? 'justify-center px-0' : ''"
        >
          <UAvatar
            v-if="logo"
            :src="logo"
            :alt="brandTitle"
            size="sm"
            class="shrink-0"
          />
          <div
            v-else
            class="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary ring ring-primary/20"
          >
            <UIcon name="i-lucide-shield-check" class="size-4" />
          </div>
          <div v-if="!collapsed" class="min-w-0">
            <p class="truncate text-sm font-semibold text-highlighted">
              {{ brandTitle }}
            </p>
            <p class="truncate text-xs text-muted">
              RBAC 权限管理
            </p>
          </div>
        </NuxtLink>
      </template>

      <template #default="{ collapsed }">
        <UDashboardSearchButton :collapsed="collapsed" class="bg-transparent ring-default" />

        <UNavigationMenu
          :collapsed="collapsed"
          :items="primaryLinks"
          orientation="vertical"
          tooltip
          popover
        />

        <UNavigationMenu
          :collapsed="collapsed"
          :items="secondaryLinks"
          orientation="vertical"
          tooltip
          class="mt-auto"
        />
      </template>

      <template #footer="{ collapsed }">
        <UserMenu :collapsed="collapsed" />
      </template>
    </UDashboardSidebar>

    <UDashboardSearch :groups="searchGroups" />

    <slot />
  </UDashboardGroup>
</template>
