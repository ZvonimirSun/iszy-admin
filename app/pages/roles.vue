<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { RawRole, ResultDto } from '@zvonimirsun/iszy-common'

const toast = useToast()
const api = useRbacApi()

const q = ref('')
const formOpen = ref(false)
const editingRole = ref<RawRole | null>(null)

const relationOpen = ref(false)
const relationMode = ref<'privileges' | 'groups'>('privileges')
const relationTarget = ref<RawRole | null>(null)

const membersOpen = ref(false)
const membersTarget = ref<RawRole | null>(null)

const detailOpen = ref(false)
const detailTarget = ref<RawRole | null>(null)
const detailRef = ref<{ refresh: () => Promise<void> | undefined }>()

const deleteOpen = ref(false)
const deleteLoading = ref(false)
const deleteTarget = ref<RawRole | null>(null)

const { data, status, error: fetchError, refresh } = await useFetch<ResultDto<RawRole[]>>('/api/roles', {
  default: () => ({
    success: true,
    message: '',
    data: []
  })
})

const roles = computed(() => data.value.data ?? [])

const filteredRoles = computed(() => {
  const keyword = q.value.trim().toLowerCase()
  if (!keyword) {
    return roles.value
  }
  return roles.value.filter(role => [
    String(role.id ?? ''),
    role.name,
    role.alias || '',
    role.desc || ''
  ].some(value => value.toLowerCase().includes(keyword)))
})

const columns: TableColumn<RawRole>[] = [
  { accessorKey: 'id', header: 'ID' },
  { id: 'name', header: '角色' },
  { accessorKey: 'desc', header: '说明' },
  { id: 'privileges', header: '权限点' },
  { id: 'flags', header: '属性' },
  { id: 'actions', header: '操作' }
]

function openCreate() {
  editingRole.value = null
  formOpen.value = true
}

function openEdit(role: RawRole) {
  editingRole.value = role
  formOpen.value = true
}

function openRelation(role: RawRole, mode: 'privileges' | 'groups') {
  relationTarget.value = role
  relationMode.value = mode
  relationOpen.value = true
}

function openMembers(role: RawRole) {
  if (isDefaultRole(role)) {
    toast.add({
      title: '默认角色不可手动管理成员',
      description: '系统会自动为注册用户维持默认角色绑定。',
      color: 'warning'
    })
    return
  }
  membersTarget.value = role
  membersOpen.value = true
}

function openDetail(role: RawRole) {
  detailTarget.value = role
  detailOpen.value = true
}

async function refreshAll() {
  await refresh()
  if (detailOpen.value && detailTarget.value?.id) {
    await detailRef.value?.refresh()
  }
}

function openDelete(role: RawRole) {
  if (isBuiltInRole(role)) {
    toast.add({
      title: '内置角色不可删除',
      description: '系统内置角色由初始化逻辑维护，无法删除。',
      color: 'warning'
    })
    return
  }
  deleteTarget.value = role
  deleteOpen.value = true
}

async function fetchRoleMembers(params: { pageIndex: number, pageSize: number, keyword?: string }) {
  if (!membersTarget.value?.id) {
    return { items: [], total: 0, pageIndex: params.pageIndex, pageSize: params.pageSize }
  }
  return api.listRoleUsers(membersTarget.value.id, params)
}

async function addRoleMembers(userIds: number[]) {
  if (!membersTarget.value?.id) {
    return
  }
  return api.addRoleUsers(membersTarget.value.id, userIds)
}

async function removeRoleMember(userId: number) {
  if (!membersTarget.value?.id) {
    return
  }
  return api.removeRoleUsers(membersTarget.value.id, [userId])
}

async function confirmDelete() {
  if (!deleteTarget.value?.id || deleteLoading.value) {
    return
  }

  deleteLoading.value = true
  try {
    await api.deleteRole(deleteTarget.value.id)
    toast.add({ title: '角色已删除', color: 'success' })
    deleteOpen.value = false
    deleteTarget.value = null
    await refresh()
  } catch (error) {
    toast.add({
      title: '删除角色失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    deleteLoading.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="roles">
    <template #header>
      <UDashboardNavbar title="角色管理">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <UButton label="新增角色" icon="i-lucide-shield-plus" @click="openCreate" />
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
          title="获取角色列表失败"
          :description="getApiErrorMessage(fetchError)"
        />

        <div class="flex flex-wrap items-center justify-between gap-3">
          <UInput
            v-model="q"
            icon="i-lucide-search"
            placeholder="搜索角色 ID、名称、标识或说明"
            class="w-full sm:max-w-sm"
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

        <UPageCard class="min-w-0" variant="subtle" :ui="{ container: 'min-w-0 p-0 sm:p-0 gap-y-0', body: 'min-w-0' }">
          <UTable
            :data="filteredRoles"
            :columns="columns"
            :loading="status === 'pending'"
            :ui="{
              root: 'max-w-full',
              base: 'min-w-[60rem]',
              thead: '[&>tr]:bg-elevated/50 [&>tr]:after:content-none',
              tbody: '[&>tr]:last:[&>td]:border-b-0',
              td: 'align-middle border-b border-default',
              separator: 'h-0'
            }"
          >
            <template #empty>
              暂无匹配角色
            </template>

            <template #id-cell="{ row }">
              <span class="font-mono text-sm text-muted">#{{ row.original.id }}</span>
            </template>

            <template #name-cell="{ row }">
              <button
                type="button"
                class="min-w-0 text-left hover:opacity-80"
                @click="openDetail(row.original)"
              >
                <p class="font-medium text-highlighted">
                  {{ row.original.alias || row.original.name }}
                </p>
                <p class="font-mono text-xs text-muted">
                  {{ row.original.name }}
                </p>
              </button>
            </template>

            <template #desc-cell="{ row }">
              <span class="text-sm text-muted">{{ row.original.desc || '暂无说明' }}</span>
            </template>

            <template #privileges-cell="{ row }">
              <div class="flex flex-wrap items-center gap-1.5">
                <UBadge
                  v-for="privilege in (row.original.privileges ?? []).slice(0, 3)"
                  :key="privilege.id ?? privilege.type"
                  color="neutral"
                  variant="outline"
                  size="sm"
                >
                  {{ privilege.type }}
                </UBadge>
                <UBadge
                  v-if="(row.original.privileges?.length ?? 0) > 3"
                  color="primary"
                  variant="subtle"
                  size="sm"
                >
                  +{{ (row.original.privileges?.length ?? 0) - 3 }}
                </UBadge>
                <span v-if="!row.original.privileges?.length" class="text-xs text-muted">
                  未授权
                </span>
              </div>
            </template>

            <template #flags-cell="{ row }">
              <div class="flex flex-wrap gap-1.5">
                <UBadge v-if="isBuiltInRole(row.original)" color="primary" variant="subtle">
                  内置
                </UBadge>
                <UBadge v-if="isDefaultRole(row.original)" color="neutral" variant="subtle">
                  默认
                </UBadge>
                <span v-if="!isBuiltInRole(row.original) && !isDefaultRole(row.original)" class="text-xs text-muted">
                  自定义
                </span>
              </div>
            </template>

            <template #actions-cell="{ row }">
              <div class="flex flex-wrap justify-end gap-1">
                <UButton
                  label="授权"
                  icon="i-lucide-key-round"
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  @click="openRelation(row.original, 'privileges')"
                />
                <UButton
                  label="用户组"
                  icon="i-lucide-network"
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  @click="openRelation(row.original, 'groups')"
                />
                <UButton
                  v-if="!isDefaultRole(row.original)"
                  label="成员"
                  icon="i-lucide-users"
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  @click="openMembers(row.original)"
                />
                <UButton
                  label="编辑"
                  icon="i-lucide-pencil"
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  @click="openEdit(row.original)"
                />
                <UButton
                  v-if="!isBuiltInRole(row.original)"
                  label="删除"
                  icon="i-lucide-trash-2"
                  size="sm"
                  color="error"
                  variant="ghost"
                  @click="openDelete(row.original)"
                />
              </div>
            </template>
          </UTable>
        </UPageCard>
      </div>

      <RolesRoleFormModal
        v-model:open="formOpen"
        :role="editingRole"
        @saved="refreshAll()"
      />

      <RolesRoleRelationModal
        v-model:open="relationOpen"
        :role="relationTarget"
        :mode="relationMode"
        @saved="refreshAll()"
      />

      <RolesRoleDetailSlideover
        ref="detailRef"
        v-model:open="detailOpen"
        :role="detailTarget"
        @edit="openEdit"
        @assign-privileges="role => openRelation(role, 'privileges')"
        @assign-groups="role => openRelation(role, 'groups')"
        @manage-members="openMembers"
      />

      <CommonMembersManageModal
        v-model:open="membersOpen"
        :title="`角色成员管理 · ${membersTarget?.alias || membersTarget?.name || ''}`"
        description="按分页查看已绑定成员，并通过增量接口添加或移出成员。"
        :fetch-members="fetchRoleMembers"
        :add-members="addRoleMembers"
        :remove-member="removeRoleMember"
        @changed="refreshAll()"
      />

      <CommonConfirmDeleteModal
        v-model:open="deleteOpen"
        title="删除角色"
        description="删除后将自动解除该角色与用户、用户组及权限点的关联。"
        :alert-title="`确认删除 ${deleteTarget?.alias || deleteTarget?.name || '该角色'}？`"
        :alert-description="deleteTarget ? `角色标识：${deleteTarget.name}` : undefined"
        :loading="deleteLoading"
        @confirm="confirmDelete"
      />
    </template>
  </UDashboardPanel>
</template>
