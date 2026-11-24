<script setup lang="ts">
import type { DropdownMenuItem, TableColumn } from '@nuxt/ui'
import type { PublicUser, ResultDto } from '@zvonimirsun/iszy-common'
import type { PageResult } from '~/composables/useRbacApi'
import { UserStatus } from '@zvonimirsun/iszy-common'
import { useUserStore } from '##stores/user'

const route = useRoute()
const toast = useToast()
const api = useRbacApi()
const userStore = useUserStore()

function parseStatusQuery(value: unknown): 'all' | UserStatus {
  const num = Number(value)
  if (value !== '' && value != null && (num === UserStatus.ENABLED || num === UserStatus.DEACTIVATED || num === UserStatus.DISABLED)) {
    return num as UserStatus
  }
  return 'all'
}

const initialKeyword = typeof route.query.keyword === 'string' ? route.query.keyword.trim() : ''
const initialStatus = parseStatusQuery(route.query.status)

const pageIndex = ref(1)
const pageSize = ref(20)
const pageSizeItems = [
  { label: '10 条/页', value: 10 },
  { label: '20 条/页', value: 20 },
  { label: '50 条/页', value: 50 },
  { label: '100 条/页', value: 100 }
]

const searchInput = ref(initialKeyword)
const keyword = ref(initialKeyword)
const statusFilter = ref<'all' | UserStatus>(initialStatus)
const hasActiveFilters = computed(() => Boolean(searchInput.value.trim()) || statusFilter.value !== 'all')

function resetFilters() {
  searchInput.value = ''
  keyword.value = ''
  statusFilter.value = 'all'
  pageIndex.value = 1
}

const formOpen = ref(false)
const editingUser = ref<PublicUser | null>(null)

const passwordOpen = ref(false)
const passwordTarget = ref<PublicUser | null>(null)

const relationOpen = ref(false)
const relationMode = ref<'roles' | 'groups'>('roles')
const relationTarget = ref<PublicUser | null>(null)

const detailOpen = ref(false)
const detailUserId = ref<number | null>(null)
const detailRef = ref<{ refresh: () => Promise<void> | undefined }>()

const deleteOpen = ref(false)
const deleteLoading = ref(false)
const deleteTarget = ref<PublicUser | null>(null)

const syncKeyword = useDebounceFn((value: string) => {
  keyword.value = value.trim()
  pageIndex.value = 1
}, 300)

watch(searchInput, (value) => {
  syncKeyword(value)
})

watch([statusFilter, pageSize], () => {
  pageIndex.value = 1
})

const queryParams = computed(() => ({
  pageIndex: pageIndex.value,
  pageSize: pageSize.value,
  keyword: keyword.value || undefined,
  status: statusFilter.value === 'all' ? undefined : statusFilter.value
}))

const { data, status, error: fetchError, refresh } = await useFetch<ResultDto<PageResult<PublicUser>>>('/api/user/page', {
  query: queryParams,
  default: () => ({
    success: true,
    message: '',
    data: {
      items: [],
      total: 0,
      pageIndex: 1,
      pageSize: 20
    }
  })
})

const pageResult = computed(() => data.value.data ?? {
  items: [],
  total: 0,
  pageIndex: pageIndex.value,
  pageSize: pageSize.value
})
const users = computed(() => pageResult.value.items)
const total = computed(() => pageResult.value.total)

const columns: TableColumn<PublicUser>[] = [
  { accessorKey: 'userId', header: 'ID' },
  { id: 'user', header: '用户' },
  { id: 'contact', header: '联系方式' },
  { accessorKey: 'status', header: '状态' },
  { id: 'actions', header: '操作' }
]

function openCreate() {
  editingUser.value = null
  formOpen.value = true
}

function openEdit(user: PublicUser) {
  editingUser.value = user
  formOpen.value = true
}

function openPassword(user: PublicUser) {
  passwordTarget.value = user
  passwordOpen.value = true
}

function openRelation(user: PublicUser, mode: 'roles' | 'groups') {
  relationTarget.value = user
  relationMode.value = mode
  relationOpen.value = true
}

function openDetail(userId: number) {
  detailUserId.value = userId
  detailOpen.value = true
}

function openDelete(user: PublicUser) {
  deleteTarget.value = user
  deleteOpen.value = true
}

async function handleStatusAction(user: PublicUser, action: 'activate' | 'ban') {
  try {
    if (action === 'activate') {
      await api.activateUser(user.userId)
      toast.add({ title: '用户已启用', description: `${getUserDisplayName(user)} 已激活。`, color: 'success' })
    } else {
      await api.banUser(user.userId)
      toast.add({ title: '用户已禁用', description: `${getUserDisplayName(user)} 已停用。`, color: 'success' })
    }
    await refreshAll()
  } catch (error) {
    toast.add({
      title: '状态变更失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  }
}

async function confirmDelete() {
  if (!deleteTarget.value || deleteLoading.value) {
    return
  }

  deleteLoading.value = true
  try {
    await api.deleteUser(deleteTarget.value.userId)
    toast.add({
      title: '用户已删除',
      description: `${getUserDisplayName(deleteTarget.value)} 已被移除。`,
      color: 'success'
    })
    deleteOpen.value = false
    deleteTarget.value = null
    if (users.value.length === 1 && pageIndex.value > 1) {
      pageIndex.value--
    } else {
      await refresh()
    }
  } catch (error) {
    toast.add({
      title: '删除用户失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    deleteLoading.value = false
  }
}

async function refreshAll() {
  await refresh()
  if (detailOpen.value && detailUserId.value) {
    await detailRef.value?.refresh()
  }
}

function getRowActionItems(user: PublicUser): DropdownMenuItem[][] {
  const isSelf = userStore.profile?.userId === user.userId

  return [[{
    label: '查看权限详情',
    icon: 'i-lucide-eye',
    onSelect: () => openDetail(user.userId)
  }, {
    label: '编辑资料',
    icon: 'i-lucide-pencil',
    onSelect: () => openEdit(user)
  }, {
    label: '设置新密码',
    icon: 'i-lucide-key-round',
    onSelect: () => openPassword(user)
  }], [{
    label: '分配角色',
    icon: 'i-lucide-shield-plus',
    onSelect: () => openRelation(user, 'roles')
  }, {
    label: '分配用户组',
    icon: 'i-lucide-network',
    onSelect: () => openRelation(user, 'groups')
  }], [{
    label: '激活账号',
    icon: 'i-lucide-check-circle',
    disabled: user.status === UserStatus.ENABLED,
    onSelect: () => handleStatusAction(user, 'activate')
  }, {
    label: '禁用账号',
    icon: 'i-lucide-ban',
    color: 'warning',
    disabled: user.status === UserStatus.DISABLED || isSelf,
    onSelect: () => handleStatusAction(user, 'ban')
  }], [{
    label: isSelf ? '不可删除当前登录账号' : '删除用户',
    icon: 'i-lucide-trash-2',
    color: 'error',
    disabled: isSelf,
    onSelect: () => openDelete(user)
  }]]
}
</script>

<template>
  <UDashboardPanel id="users">
    <template #header>
      <UDashboardNavbar title="用户管理">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <UButton label="新增用户" icon="i-lucide-user-plus" @click="openCreate" />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="space-y-4">
        <UAlert
          v-if="fetchError"
          color="error"
          variant="subtle"
          icon="i-lucide-shield-alert"
          title="获取用户列表失败"
          :description="getApiErrorMessage(fetchError)"
        />

        <div class="flex flex-wrap items-center justify-between gap-3">
          <UInput
            v-model="searchInput"
            icon="i-lucide-search"
            placeholder="全库搜索用户 ID、用户名、昵称、邮箱或手机号"
            class="w-full sm:max-w-sm"
          />

          <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <USelect
              v-model="statusFilter"
              :items="[...USER_STATUS_FILTER_ITEMS]"
              class="w-full sm:w-32"
            />
            <USelect
              v-model="pageSize"
              :items="pageSizeItems"
              class="w-full sm:w-28"
            />
            <UButton
              v-if="hasActiveFilters"
              label="重置"
              icon="i-lucide-rotate-ccw"
              color="neutral"
              variant="ghost"
              @click="resetFilters"
            />
            <UButton
              label="刷新"
              icon="i-lucide-refresh-cw"
              color="neutral"
              variant="outline"
              :loading="status === 'pending'"
              @click="refresh()"
            />
          </div>
        </div>

        <UPageCard class="min-w-0" variant="subtle" :ui="{ container: 'min-w-0 p-0 sm:p-0 gap-y-0', body: 'min-w-0' }">
          <UTable
            :data="users"
            :columns="columns"
            :loading="status === 'pending'"
            :ui="{
              root: 'max-w-full',
              base: 'min-w-[52rem]',
              thead: '[&>tr]:bg-elevated/50 [&>tr]:after:content-none',
              tbody: '[&>tr]:last:[&>td]:border-b-0',
              td: 'align-middle border-b border-default',
              separator: 'h-0'
            }"
          >
            <template #empty>
              暂无匹配用户
            </template>

            <template #userId-cell="{ row }">
              <span class="font-mono text-sm text-muted">#{{ row.original.userId }}</span>
            </template>

            <template #user-cell="{ row }">
              <button
                type="button"
                class="flex items-center gap-3 text-left hover:opacity-80"
                @click="openDetail(row.original.userId)"
              >
                <UAvatar :alt="getUserDisplayName(row.original)" size="md" />
                <div class="min-w-0">
                  <p class="truncate font-medium text-highlighted">
                    {{ getUserDisplayName(row.original) }}
                  </p>
                  <p class="truncate text-xs text-muted">
                    @{{ row.original.userName }}
                  </p>
                </div>
              </button>
            </template>

            <template #contact-cell="{ row }">
              <div class="space-y-0.5 text-sm">
                <p class="text-highlighted">
                  {{ row.original.email || '未绑定邮箱' }}
                </p>
                <p class="text-xs text-muted">
                  {{ row.original.mobile || '未绑定手机号' }}
                </p>
              </div>
            </template>

            <template #status-cell="{ row }">
              <UBadge :color="getUserStatusMeta(row.original.status).color" variant="subtle">
                {{ getUserStatusMeta(row.original.status).label }}
              </UBadge>
            </template>

            <template #actions-cell="{ row }">
              <div class="flex items-center justify-end gap-1">
                <UButton
                  label="详情"
                  icon="i-lucide-eye"
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  @click="openDetail(row.original.userId)"
                />
                <UButton
                  label="角色"
                  icon="i-lucide-shield-plus"
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  @click="openRelation(row.original, 'roles')"
                />
                <UDropdownMenu :items="getRowActionItems(row.original)" :content="{ align: 'end' }">
                  <UButton
                    icon="i-lucide-ellipsis-vertical"
                    size="sm"
                    color="neutral"
                    variant="ghost"
                    aria-label="更多操作"
                  />
                </UDropdownMenu>
              </div>
            </template>
          </UTable>
        </UPageCard>

        <div class="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
          <span>共 {{ total }} 名用户 · 第 {{ pageIndex }} 页</span>
          <UPagination
            v-if="total > pageSize"
            v-model:page="pageIndex"
            :items-per-page="pageSize"
            :total="total"
          />
        </div>
      </div>

      <UsersUserFormModal
        v-model:open="formOpen"
        :user="editingUser"
        @saved="refreshAll"
      />

      <UsersUserPasswordModal
        v-model:open="passwordOpen"
        :user="passwordTarget"
        @saved="refreshAll"
      />

      <UsersUserRelationModal
        v-model:open="relationOpen"
        :user="relationTarget"
        :mode="relationMode"
        @saved="refreshAll"
      />

      <UsersUserDetailSlideover
        ref="detailRef"
        v-model:open="detailOpen"
        :user-id="detailUserId"
        @edit="openEdit"
        @password="openPassword"
        @assign-roles="user => openRelation(user, 'roles')"
        @assign-groups="user => openRelation(user, 'groups')"
        @toggle-status="handleStatusAction"
      />

      <CommonConfirmDeleteModal
        v-model:open="deleteOpen"
        title="删除用户"
        description="删除后该用户账号将被移除，且无法恢复。"
        :alert-title="`确认删除 ${getUserDisplayName(deleteTarget)}？`"
        :alert-description="deleteTarget ? `用户 ID：#${deleteTarget.userId}，用户名：${deleteTarget.userName}` : undefined"
        :loading="deleteLoading"
        @confirm="confirmDelete"
      />
    </template>
  </UDashboardPanel>
</template>
