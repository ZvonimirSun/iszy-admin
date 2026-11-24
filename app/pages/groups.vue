<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { RawGroup, ResultDto } from '@zvonimirsun/iszy-common'
import type { FlattenedGroup } from '~/utils/rbac'

const toast = useToast()
const api = useRbacApi()

const q = ref('')
const formOpen = ref(false)
const editingGroup = ref<RawGroup | null>(null)
const defaultParentId = ref<number | null>(null)

const roleRelationOpen = ref(false)
const roleRelationTarget = ref<RawGroup | null>(null)

const membersOpen = ref(false)
const membersTarget = ref<RawGroup | null>(null)

const deleteOpen = ref(false)
const deleteLoading = ref(false)
const deleteTarget = ref<FlattenedGroup | null>(null)

const { data, status, error: fetchError, refresh } = await useFetch<ResultDto<RawGroup[]>>('/api/groups', {
  default: () => ({
    success: true,
    message: '',
    data: []
  })
})

const groups = computed(() => data.value.data ?? [])
const treeGroups = computed(() => flattenGroupTree(groups.value))

const filteredGroups = computed(() => {
  const keyword = q.value.trim().toLowerCase()
  if (!keyword) {
    return treeGroups.value
  }
  return treeGroups.value.filter(group => [
    String(group.id ?? ''),
    group.name,
    group.alias || '',
    group.parentLabel || ''
  ].some(value => value.toLowerCase().includes(keyword)))
})

const columns: TableColumn<FlattenedGroup>[] = [
  { accessorKey: 'id', header: 'ID' },
  { id: 'name', header: '用户组层级' },
  { id: 'parent', header: '上级分组' },
  { id: 'roles', header: '关联角色' },
  { id: 'actions', header: '操作' }
]

function openCreate(parentId: number | null = null) {
  editingGroup.value = null
  defaultParentId.value = parentId
  formOpen.value = true
}

function openEdit(group: RawGroup) {
  editingGroup.value = group
  defaultParentId.value = null
  formOpen.value = true
}

function openRoles(group: RawGroup) {
  roleRelationTarget.value = group
  roleRelationOpen.value = true
}

function openMembers(group: RawGroup) {
  membersTarget.value = group
  membersOpen.value = true
}

function openDelete(group: FlattenedGroup) {
  if (group.childCount > 0) {
    toast.add({
      title: '请先删除子用户组',
      description: `「${group.alias || group.name}」下仍有 ${group.childCount} 个子用户组。`,
      color: 'warning'
    })
    return
  }
  deleteTarget.value = group
  deleteOpen.value = true
}

async function fetchGroupMembers(params: { pageIndex: number, pageSize: number, keyword?: string }) {
  if (!membersTarget.value?.id) {
    return { items: [], total: 0, pageIndex: params.pageIndex, pageSize: params.pageSize }
  }
  return api.listGroupUsers(membersTarget.value.id, params)
}

async function addGroupMembers(userIds: number[]) {
  if (!membersTarget.value?.id) {
    return
  }
  return api.addGroupUsers(membersTarget.value.id, userIds)
}

async function removeGroupMember(userId: number) {
  if (!membersTarget.value?.id) {
    return
  }
  return api.removeGroupUsers(membersTarget.value.id, [userId])
}

async function confirmDelete() {
  if (!deleteTarget.value?.id || deleteLoading.value) {
    return
  }

  deleteLoading.value = true
  try {
    await api.deleteGroup(deleteTarget.value.id)
    toast.add({ title: '用户组已删除', color: 'success' })
    deleteOpen.value = false
    deleteTarget.value = null
    await refresh()
  } catch (error) {
    toast.add({
      title: '删除用户组失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    deleteLoading.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="groups">
    <template #header>
      <UDashboardNavbar title="用户组管理">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <UButton label="新增用户组" icon="i-lucide-network" @click="openCreate(null)" />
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
          title="获取用户组列表失败"
          :description="getApiErrorMessage(fetchError)"
        />

        <div class="flex flex-wrap items-center justify-between gap-3">
          <UInput
            v-model="q"
            icon="i-lucide-search"
            placeholder="搜索用户组 ID、名称或标识"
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
            :data="filteredGroups"
            :columns="columns"
            :loading="status === 'pending'"
            :ui="{
              root: 'max-w-full',
              base: 'min-w-[58rem]',
              thead: '[&>tr]:bg-elevated/50 [&>tr]:after:content-none',
              tbody: '[&>tr]:last:[&>td]:border-b-0',
              td: 'align-middle border-b border-default',
              separator: 'h-0'
            }"
          >
            <template #empty>
              暂无匹配用户组
            </template>

            <template #id-cell="{ row }">
              <span class="font-mono text-sm text-muted">#{{ row.original.id }}</span>
            </template>

            <template #name-cell="{ row }">
              <div class="flex items-center gap-2" :style="{ paddingLeft: `${row.original.depth * 1.25}rem` }">
                <UIcon
                  v-if="row.original.depth > 0"
                  name="i-lucide-corner-down-right"
                  class="size-4 shrink-0 text-muted"
                />
                <div class="min-w-0">
                  <p class="font-medium text-highlighted">
                    {{ row.original.alias || row.original.name }}
                  </p>
                  <p class="font-mono text-xs text-muted">
                    {{ row.original.name }}
                  </p>
                </div>
              </div>
            </template>

            <template #parent-cell="{ row }">
              <span v-if="row.original.parentLabel" class="text-sm text-highlighted">
                {{ row.original.parentLabel }}
              </span>
              <span v-else class="text-xs text-muted">顶级分组</span>
            </template>

            <template #roles-cell="{ row }">
              <div class="flex flex-wrap gap-1.5">
                <UBadge
                  v-for="role in row.original.roles ?? []"
                  :key="role.id ?? role.name"
                  color="primary"
                  variant="subtle"
                  size="sm"
                >
                  {{ role.alias || role.name }}
                </UBadge>
                <span v-if="!row.original.roles?.length" class="text-xs text-muted">
                  未绑定角色
                </span>
              </div>
            </template>

            <template #actions-cell="{ row }">
              <div class="flex flex-wrap justify-end gap-1">
                <UButton
                  label="子组"
                  icon="i-lucide-plus"
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  @click="openCreate(row.original.id ?? null)"
                />
                <UButton
                  label="角色"
                  icon="i-lucide-shield-check"
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  @click="openRoles(row.original)"
                />
                <UButton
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

      <GroupsGroupFormModal
        v-model:open="formOpen"
        :group="editingGroup"
        :groups="groups"
        :default-parent-id="defaultParentId"
        @saved="refresh()"
      />

      <GroupsGroupRelationModal
        v-model:open="roleRelationOpen"
        :group="roleRelationTarget"
        @saved="refresh()"
      />

      <CommonMembersManageModal
        v-model:open="membersOpen"
        :title="`用户组成员管理 · ${membersTarget?.alias || membersTarget?.name || ''}`"
        description="按分页查看当前组成员，并通过增量接口添加或移出成员。"
        :fetch-members="fetchGroupMembers"
        :add-members="addGroupMembers"
        :remove-member="removeGroupMember"
      />

      <CommonConfirmDeleteModal
        v-model:open="deleteOpen"
        title="删除用户组"
        description="删除后将自动解除该用户组与成员用户、角色的关联。"
        :alert-title="`确认删除 ${deleteTarget?.alias || deleteTarget?.name || '该用户组'}？`"
        :alert-description="deleteTarget ? `用户组标识：${deleteTarget.name}` : undefined"
        :loading="deleteLoading"
        @confirm="confirmDelete"
      />
    </template>
  </UDashboardPanel>
</template>
