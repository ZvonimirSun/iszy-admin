<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { RawPrivilege, RawRole, ResultDto } from '@zvonimirsun/iszy-common'

const toast = useToast()
const api = useRbacApi()

const q = ref('')
const namespaceFilter = ref('all')

const formOpen = ref(false)
const editingPrivilege = ref<RawPrivilege | null>(null)

const rolesOpen = ref(false)
const rolesTarget = ref<RawPrivilege | null>(null)

const deleteOpen = ref(false)
const deleteLoading = ref(false)
const deleteTarget = ref<RawPrivilege | null>(null)

const [
  { data: privilegesResult, status, error: fetchError, refresh: refreshPrivileges },
  { data: rolesResult, refresh: refreshRoles }
] = await Promise.all([
  useFetch<ResultDto<RawPrivilege[]>>('/api/privileges', {
    default: () => ({ success: true, message: '', data: [] })
  }),
  useFetch<ResultDto<RawRole[]>>('/api/roles', {
    default: () => ({ success: true, message: '', data: [] })
  })
])

const privileges = computed(() => privilegesResult.value.data ?? [])
const roles = computed(() => rolesResult.value.data ?? [])

const roleRefsByPrivilegeId = computed(() => {
  const map = new Map<number, RawRole[]>()
  for (const role of roles.value) {
    for (const privilege of role.privileges ?? []) {
      if (privilege.id == null) {
        continue
      }
      const list = map.get(privilege.id) ?? []
      list.push(role)
      map.set(privilege.id, list)
    }
  }
  return map
})

const namespaceItems = computed(() => {
  const namespaces = Array.from(new Set(privileges.value.map(item => getPrivilegeNamespace(item.type)))).sort()
  return [
    { label: '全部分组', value: 'all' },
    ...namespaces.map(ns => ({ label: ns, value: ns }))
  ]
})

const filteredPrivileges = computed(() => {
  const keyword = q.value.trim().toLowerCase()
  return privileges.value.filter((item) => {
    const matchNamespace = namespaceFilter.value === 'all'
      || getPrivilegeNamespace(item.type) === namespaceFilter.value
    const matchKeyword = !keyword || [
      String(item.id ?? ''),
      item.type
    ].some(value => value.toLowerCase().includes(keyword))

    return matchNamespace && matchKeyword
  })
})

const columns: TableColumn<RawPrivilege>[] = [
  { accessorKey: 'id', header: 'ID' },
  { id: 'namespace', header: '分组' },
  { accessorKey: 'type', header: '权限标识' },
  { id: 'roles', header: '引用角色' },
  { id: 'actions', header: '操作' }
]

function openCreate() {
  editingPrivilege.value = null
  formOpen.value = true
}

function openEdit(privilege: RawPrivilege) {
  editingPrivilege.value = privilege
  formOpen.value = true
}

function openRoles(privilege: RawPrivilege) {
  rolesTarget.value = privilege
  rolesOpen.value = true
}

function openDelete(privilege: RawPrivilege) {
  deleteTarget.value = privilege
  deleteOpen.value = true
}

async function refreshAll() {
  await Promise.all([refreshPrivileges(), refreshRoles()])
}

async function confirmDelete() {
  if (!deleteTarget.value?.id || deleteLoading.value) {
    return
  }

  deleteLoading.value = true
  try {
    await api.deletePrivilege(deleteTarget.value.id)
    toast.add({ title: '权限点已删除', color: 'success' })
    deleteOpen.value = false
    deleteTarget.value = null
    await refreshAll()
  } catch (error) {
    toast.add({
      title: '删除权限点失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    deleteLoading.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="permissions">
    <template #header>
      <UDashboardNavbar title="权限管理">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>

        <template #right>
          <UButton label="新增权限" icon="i-lucide-key-round" @click="openCreate" />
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
          title="获取权限列表失败"
          :description="getApiErrorMessage(fetchError)"
        />

        <div class="flex flex-wrap items-center justify-between gap-3">
          <UInput
            v-model="q"
            icon="i-lucide-search"
            placeholder="搜索权限 ID 或权限标识"
            class="w-full sm:max-w-sm"
          />

          <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <USelect
              v-model="namespaceFilter"
              :items="namespaceItems"
              class="w-full sm:w-36"
            />
            <UButton
              label="刷新"
              icon="i-lucide-refresh-cw"
              color="neutral"
              variant="outline"
              :loading="status === 'pending'"
              @click="refreshAll()"
            />
          </div>
        </div>

        <UPageCard class="min-w-0" variant="subtle" :ui="{ container: 'min-w-0 p-0 sm:p-0 gap-y-0', body: 'min-w-0' }">
          <UTable
            :data="filteredPrivileges"
            :columns="columns"
            :loading="status === 'pending'"
            :ui="{
              root: 'max-w-full',
              base: 'min-w-[50rem]',
              thead: '[&>tr]:bg-elevated/50 [&>tr]:after:content-none',
              tbody: '[&>tr]:last:[&>td]:border-b-0',
              td: 'align-middle border-b border-default',
              separator: 'h-0'
            }"
          >
            <template #empty>
              暂无匹配权限点
            </template>

            <template #id-cell="{ row }">
              <span class="font-mono text-sm text-muted">#{{ row.original.id }}</span>
            </template>

            <template #namespace-cell="{ row }">
              <UBadge color="neutral" variant="subtle" size="sm">
                {{ getPrivilegeNamespace(row.original.type) }}
              </UBadge>
            </template>

            <template #type-cell="{ row }">
              <span class="font-mono text-sm font-medium text-highlighted">{{ row.original.type }}</span>
            </template>

            <template #roles-cell="{ row }">
              <div class="flex flex-wrap gap-1.5">
                <UBadge
                  v-for="role in (row.original.id != null ? roleRefsByPrivilegeId.get(row.original.id) ?? [] : [])"
                  :key="role.id ?? role.name"
                  color="primary"
                  variant="subtle"
                  size="sm"
                >
                  {{ role.alias || role.name }}
                </UBadge>
                <span
                  v-if="!(row.original.id != null ? roleRefsByPrivilegeId.get(row.original.id)?.length : 0)"
                  class="text-xs text-muted"
                >
                  未被角色引用
                </span>
              </div>
            </template>

            <template #actions-cell="{ row }">
              <div class="flex flex-wrap justify-end gap-1">
                <UButton
                  label="引用角色"
                  icon="i-lucide-shield-check"
                  size="sm"
                  color="neutral"
                  variant="ghost"
                  @click="openRoles(row.original)"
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

      <PermissionsPermissionFormModal
        v-model:open="formOpen"
        :privilege="editingPrivilege"
        @saved="refreshAll"
      />

      <PermissionsPermissionRolesModal
        v-model:open="rolesOpen"
        :privilege="rolesTarget"
        @saved="refreshAll"
      />

      <CommonConfirmDeleteModal
        v-model:open="deleteOpen"
        title="删除权限点"
        description="删除后将自动解除该权限点与角色的关联。"
        :alert-title="`确认删除 ${deleteTarget?.type || '该权限点'}？`"
        :alert-description="deleteTarget ? `权限 ID：#${deleteTarget.id}` : undefined"
        :loading="deleteLoading"
        @confirm="confirmDelete"
      />
    </template>
  </UDashboardPanel>
</template>
