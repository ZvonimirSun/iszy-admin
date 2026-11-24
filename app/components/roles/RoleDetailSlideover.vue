<script setup lang="ts">
import type { RawGroup, RawRole } from '@zvonimirsun/iszy-common'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  role?: RawRole | null
}>()

const emit = defineEmits<{
  edit: [role: RawRole]
  assignPrivileges: [role: RawRole]
  assignGroups: [role: RawRole]
  manageMembers: [role: RawRole]
}>()

const toast = useToast()
const api = useRbacApi()

const loading = ref(false)
const detail = ref<RawRole>()
const boundGroups = ref<RawGroup[]>([])
const memberTotal = ref(0)

watch(
  [open, () => props.role?.id],
  async ([isOpen, roleId]) => {
    if (!isOpen || !roleId) {
      return
    }
    await fetchDetail(roleId)
  },
  { immediate: true }
)

async function fetchDetail(roleId: number) {
  loading.value = true
  try {
    const [roleDetail, groups, membersPage] = await Promise.all([
      api.getRoleDetail(roleId),
      api.listGroups(),
      api.listRoleUsers(roleId, { pageIndex: 1, pageSize: 1 })
    ])
    detail.value = roleDetail
    boundGroups.value = groups.filter(group => group.roles?.some(groupRole => isSameRole(roleDetail, groupRole)))
    memberTotal.value = membersPage.total
  } catch (error) {
    toast.add({
      title: '加载角色详情失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

const groupedPrivileges = computed(() => {
  const map = new Map<string, string[]>()
  for (const privilege of detail.value?.privileges ?? []) {
    const ns = getPrivilegeNamespace(privilege.type)
    const list = map.get(ns) ?? []
    list.push(privilege.type)
    map.set(ns, list)
  }
  return Array.from(map.entries())
})

defineExpose({
  refresh: () => {
    if (props.role?.id) {
      return fetchDetail(props.role.id)
    }
  }
})
</script>

<template>
  <USlideover
    v-model:open="open"
    :title="detail ? (detail.alias || detail.name) : '角色详情'"
    :description="detail ? `角色 ID #${detail.id} · 标识 ${detail.name}` : '查看角色授权与关联概况'"
  >
    <template #body>
      <div v-if="loading" class="space-y-3 py-8 text-center text-sm text-muted">
        正在加载角色详情...
      </div>

      <div v-else-if="detail" class="space-y-6">
        <div class="flex flex-wrap gap-2">
          <UButton
            label="授权"
            icon="i-lucide-key-round"
            size="sm"
            color="neutral"
            variant="outline"
            @click="emit('assignPrivileges', detail)"
          />
          <UButton
            label="关联用户组"
            icon="i-lucide-network"
            size="sm"
            color="neutral"
            variant="outline"
            @click="emit('assignGroups', detail)"
          />
          <UButton
            v-if="!isDefaultRole(detail)"
            label="管理成员"
            icon="i-lucide-users"
            size="sm"
            color="neutral"
            variant="outline"
            @click="emit('manageMembers', detail)"
          />
          <UButton
            label="编辑角色"
            icon="i-lucide-pencil"
            size="sm"
            color="neutral"
            variant="outline"
            @click="emit('edit', detail)"
          />
        </div>

        <UCard variant="subtle" :ui="{ body: 'space-y-3 p-4' }">
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">角色标识</span>
            <span class="font-mono font-medium text-highlighted">{{ detail.name }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">角色名称</span>
            <span class="font-medium text-highlighted">{{ detail.alias || '-' }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">属性</span>
            <div class="flex gap-1.5">
              <UBadge
                v-if="isBuiltInRole(detail)"
                color="primary"
                variant="subtle"
                size="sm"
              >
                内置
              </UBadge>
              <UBadge
                v-if="isDefaultRole(detail)"
                color="neutral"
                variant="subtle"
                size="sm"
              >
                默认
              </UBadge>
              <span v-if="!isBuiltInRole(detail) && !isDefaultRole(detail)" class="text-xs text-muted">自定义</span>
            </div>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">直接关联成员</span>
            <span class="font-medium text-highlighted">{{ memberTotal }} 人</span>
          </div>
          <div class="space-y-1 text-sm">
            <span class="text-muted">角色说明</span>
            <p class="text-highlighted">
              {{ detail.desc || '暂无说明' }}
            </p>
          </div>
        </UCard>

        <div class="space-y-2">
          <h3 class="text-sm font-semibold text-highlighted">
            关联用户组（{{ boundGroups.length }}）
          </h3>
          <div v-if="boundGroups.length" class="flex flex-wrap gap-1.5">
            <UBadge
              v-for="group in boundGroups"
              :key="group.id ?? group.name"
              color="neutral"
              variant="subtle"
            >
              {{ group.alias || group.name }}
            </UBadge>
          </div>
          <p v-else class="text-sm text-muted">
            暂未关联用户组
          </p>
        </div>

        <div class="space-y-2">
          <h3 class="text-sm font-semibold text-highlighted">
            已授权权限点（{{ detail.privileges?.length ?? 0 }}）
          </h3>
          <div v-if="groupedPrivileges.length" class="space-y-3">
            <div
              v-for="[namespace, list] in groupedPrivileges"
              :key="namespace"
              class="rounded-md border border-default p-3"
            >
              <p class="mb-2 text-xs font-medium text-muted">
                {{ namespace }}
              </p>
              <div class="flex flex-wrap gap-1.5">
                <UBadge
                  v-for="code in list"
                  :key="code"
                  color="neutral"
                  variant="outline"
                >
                  {{ code }}
                </UBadge>
              </div>
            </div>
          </div>
          <p v-else class="text-sm text-muted">
            暂未授权权限点
          </p>
        </div>
      </div>
    </template>
  </USlideover>
</template>
