<script setup lang="ts">
import type { PublicUser, ResultDto } from '@zvonimirsun/iszy-common'
import type { PageResult, RbacStats } from '~/composables/useRbacApi'
import { UserStatus } from '@zvonimirsun/iszy-common'

const [
  { data: statsResult, status: statsStatus, error: statsError, refresh: refreshStats },
  { data: usersResult, status: usersStatus, error: usersError, refresh: refreshUsers }
] = await Promise.all([
  useFetch<ResultDto<RbacStats>>('/api/user/stats', {
    default: () => ({
      success: true,
      message: '',
      data: {
        users: { total: 0, enabled: 0, deactivated: 0, disabled: 0 },
        roles: 0,
        groups: 0,
        privileges: 0
      }
    })
  }),
  useFetch<ResultDto<PageResult<PublicUser>>>('/api/user/page', {
    query: { pageIndex: 1, pageSize: 5 },
    default: () => ({
      success: true,
      message: '',
      data: { items: [], total: 0, pageIndex: 1, pageSize: 5 }
    })
  })
])

const refreshing = computed(() => statsStatus.value === 'pending' || usersStatus.value === 'pending')
const anyError = computed(() => statsError.value || usersError.value)
const rbacStats = computed(() => statsResult.value.data ?? {
  users: { total: 0, enabled: 0, deactivated: 0, disabled: 0 },
  roles: 0,
  groups: 0,
  privileges: 0
})
const recentUsers = computed(() => usersResult.value.data?.items ?? [])

const enabledRate = computed(() => {
  if (!rbacStats.value.users.total) {
    return '0%'
  }
  return `${Math.round((rbacStats.value.users.enabled / rbacStats.value.users.total) * 100)}%`
})

const stats = computed(() => [
  {
    label: '用户总数',
    value: statsStatus.value === 'pending' ? '...' : rbacStats.value.users.total,
    description: `${rbacStats.value.users.enabled} 个已启用（启用率 ${enabledRate.value}）`,
    icon: 'i-lucide-users',
    to: '/users'
  },
  {
    label: '角色数',
    value: statsStatus.value === 'pending' ? '...' : rbacStats.value.roles,
    description: '控制后台与工具访问边界',
    icon: 'i-lucide-shield-check',
    to: '/roles'
  },
  {
    label: '用户组',
    value: statsStatus.value === 'pending' ? '...' : rbacStats.value.groups,
    description: '组织架构与批量授权分组',
    icon: 'i-lucide-network',
    to: '/groups'
  },
  {
    label: '权限点',
    value: statsStatus.value === 'pending' ? '...' : rbacStats.value.privileges,
    description: '细粒度资源访问标识',
    icon: 'i-lucide-key-round',
    to: '/permissions'
  }
])

const statusBreakdown = computed(() => [
  {
    label: '启用',
    value: rbacStats.value.users.enabled,
    icon: 'i-lucide-check-circle',
    color: 'success' as const,
    to: `/users?status=${UserStatus.ENABLED}`
  },
  {
    label: '待激活',
    value: rbacStats.value.users.deactivated,
    icon: 'i-lucide-clock-3',
    color: 'warning' as const,
    to: `/users?status=${UserStatus.DEACTIVATED}`
  },
  {
    label: '已禁用',
    value: rbacStats.value.users.disabled,
    icon: 'i-lucide-ban',
    color: 'neutral' as const,
    to: `/users?status=${UserStatus.DISABLED}`
  }
])

const quickEntries = [
  { label: '管理用户与密码', description: '全库搜索、新建账号、编辑资料、直接设置新密码与启停', to: '/users', icon: 'i-lucide-users' },
  { label: '配置角色授权', description: '维护角色权限点、用户组及分页成员管理', to: '/roles', icon: 'i-lucide-shield-check' },
  { label: '维护用户组层级', description: '管理树形用户组、角色继承与组成员', to: '/groups', icon: 'i-lucide-network' },
  { label: '管理权限标识', description: '按资源分组检索权限点与引用角色', to: '/permissions', icon: 'i-lucide-key-round' }
]

async function refreshAll() {
  await Promise.all([refreshStats(), refreshUsers()])
}
</script>

<template>
  <UDashboardPanel id="home">
    <template #header>
      <UDashboardNavbar title="用户权限中心">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <div class="flex items-center gap-2">
            <UButton
              label="刷新"
              icon="i-lucide-refresh-cw"
              color="neutral"
              variant="outline"
              :loading="refreshing"
              @click="refreshAll"
            />
            <UButton to="/users" label="用户管理" icon="i-lucide-users" />
          </div>
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="space-y-6">
        <UAlert
          v-if="anyError"
          color="error"
          variant="subtle"
          icon="i-lucide-shield-alert"
          title="部分 RBAC 数据加载失败"
          :description="getApiErrorMessage(anyError)"
        />

        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <UCard
            v-for="stat in stats"
            :key="stat.label"
            variant="subtle"
            :ui="{ body: 'p-4 sm:p-5' }"
          >
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-4">
                <div class="min-w-0">
                  <div class="mb-3 flex size-9 items-center justify-center rounded-md bg-primary/10 text-primary ring ring-primary/15">
                    <UIcon :name="stat.icon" class="size-5" />
                  </div>
                  <p class="text-sm font-medium text-muted">
                    {{ stat.label }}
                  </p>
                  <p class="mt-1 text-3xl font-semibold text-highlighted">
                    {{ stat.value }}
                  </p>
                </div>
                <UButton
                  :to="stat.to"
                  icon="i-lucide-arrow-up-right"
                  color="neutral"
                  variant="ghost"
                  size="xs"
                  :aria-label="`进入${stat.label}`"
                />
              </div>
              <p class="text-xs text-muted">
                {{ stat.description }}
              </p>
            </div>
          </UCard>
        </div>

        <div class="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div class="space-y-4">
            <UCard variant="subtle" :ui="{ header: 'px-4 py-4 sm:px-5', body: 'px-4 py-4 sm:px-5' }">
              <template #header>
                <h2 class="text-base font-semibold text-highlighted">
                  账号状态分布
                </h2>
                <p class="mt-1 text-sm text-muted">
                  全库实时统计启用、待激活与禁用账号数量，点击可按状态筛选用户。
                </p>
              </template>

              <div class="grid divide-y divide-default rounded-md border border-default bg-default sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <NuxtLink
                  v-for="item in statusBreakdown"
                  :key="item.label"
                  :to="item.to"
                  class="block px-4 py-3 transition-colors hover:bg-elevated/60"
                >
                  <div class="flex items-center gap-2 text-sm text-muted">
                    <UIcon :name="item.icon" class="size-4" />
                    <span>{{ item.label }}</span>
                  </div>
                  <div class="mt-3 flex items-end justify-between gap-3">
                    <span class="text-2xl font-semibold text-highlighted">{{ item.value }}</span>
                    <UBadge :color="item.color" variant="subtle">
                      账号
                    </UBadge>
                  </div>
                </NuxtLink>
              </div>
            </UCard>

            <UCard variant="subtle" :ui="{ header: 'px-4 py-4 sm:px-5', body: 'px-4 py-4 sm:px-5' }">
              <template #header>
                <h2 class="text-base font-semibold text-highlighted">
                  常用入口
                </h2>
                <p class="mt-1 text-sm text-muted">
                  快速进入权限中心的各项管理工作区。
                </p>
              </template>

              <div class="grid gap-3 sm:grid-cols-2">
                <NuxtLink
                  v-for="entry in quickEntries"
                  :key="entry.to"
                  :to="entry.to"
                  class="flex items-start gap-3 rounded-md border border-default bg-default p-3.5 transition-colors hover:bg-elevated/60"
                >
                  <div class="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <UIcon :name="entry.icon" class="size-4" />
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm font-medium text-highlighted">
                      {{ entry.label }}
                    </p>
                    <p class="mt-0.5 text-xs text-muted">
                      {{ entry.description }}
                    </p>
                  </div>
                </NuxtLink>
              </div>
            </UCard>
          </div>

          <UCard variant="subtle" :ui="{ header: 'px-4 py-4 sm:px-5', body: 'p-0', footer: 'px-4 py-3 sm:px-5' }">
            <template #header>
              <h2 class="text-base font-semibold text-highlighted">
                最近创建用户
              </h2>
              <p class="mt-1 text-sm text-muted">
                点击用户可快速在用户管理中定位并查看详情。
              </p>
            </template>

            <div class="divide-y divide-default">
              <div v-if="usersStatus === 'pending'" class="px-5 py-8 text-center text-sm text-muted">
                加载用户中...
              </div>
              <div v-else-if="!recentUsers.length" class="px-5 py-8 text-center text-sm text-muted">
                暂无用户数据
              </div>
              <NuxtLink
                v-for="user in recentUsers"
                :key="user.userId"
                :to="{ path: '/users', query: { keyword: user.userName } }"
                class="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-elevated/60 sm:px-5"
              >
                <UAvatar :alt="getUserDisplayName(user)" size="md" class="shrink-0" />
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-highlighted">
                    {{ getUserDisplayName(user) }}
                  </p>
                  <p class="mt-0.5 truncate text-xs text-muted">
                    #{{ user.userId }} · {{ user.email || user.mobile || `@${user.userName}` }}
                  </p>
                </div>
                <UBadge :color="getUserStatusMeta(user.status).color" variant="subtle" class="shrink-0">
                  {{ getUserStatusMeta(user.status).label }}
                </UBadge>
              </NuxtLink>
            </div>

            <template #footer>
              <div class="flex justify-end">
                <UButton
                  to="/users"
                  label="进入用户管理"
                  trailing-icon="i-lucide-arrow-right"
                  color="neutral"
                  variant="ghost"
                />
              </div>
            </template>
          </UCard>
        </div>
      </div>
    </template>
  </UDashboardPanel>
</template>
