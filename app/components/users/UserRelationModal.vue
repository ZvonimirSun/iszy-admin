<script setup lang="ts">
import type { PublicUser, RawGroup, RawRole } from '@zvonimirsun/iszy-common'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  user?: PublicUser | null
  mode: 'roles' | 'groups'
}>()

const emit = defineEmits<{
  saved: []
}>()

const toast = useToast()
const api = useRbacApi()

const loading = ref(false)
const saving = ref(false)
const roles = ref<RawRole[]>([])
const groups = ref<RawGroup[]>([])
const selectedIds = ref<number[]>([])

const defaultRoleIds = computed(() => roles.value
  .filter(isDefaultRole)
  .map(role => role.id)
  .filter((id): id is number => id != null))

const options = computed(() => {
  if (props.mode === 'roles') {
    return roles.value
      .filter(role => role.id != null)
      .map(role => ({
        id: role.id!,
        label: role.alias || role.name,
        description: isDefaultRole(role) ? `${role.name} · 默认角色` : (role.desc || role.name),
        disabled: isDefaultRole(role)
      }))
  }

  return flattenGroupTree(groups.value)
    .filter(group => group.id != null)
    .map(group => ({
      id: group.id!,
      label: `${'— '.repeat(group.depth)}${group.alias || group.name}`,
      description: group.name
    }))
})

const selectedModel = computed<number[]>({
  get: () => selectedIds.value,
  set: (ids) => {
    selectedIds.value = props.mode === 'roles' ? withDefaultRoleIds(ids) : ids
  }
})

const modalTitle = computed(() => props.mode === 'roles' ? '分配用户角色' : '分配用户组')
const modalDesc = computed(() => {
  if (!props.user) {
    return ''
  }
  const name = getUserDisplayName(props.user)
  return props.mode === 'roles'
    ? `为 ${name} 配置直接关联的角色集合。`
    : `为 ${name} 配置所属用户组，用户将自动继承组关联角色。`
})

watch(
  [open, () => props.user?.userId, () => props.mode],
  async ([isOpen, userId]) => {
    if (!isOpen || !userId) {
      return
    }
    await loadRelations(userId)
  },
  { immediate: true }
)

async function loadRelations(userId: number) {
  loading.value = true
  selectedIds.value = []
  try {
    if (props.mode === 'roles') {
      const [roleList, detail] = await Promise.all([
        api.listRoles(),
        api.getUserDetail(userId)
      ])
      roles.value = roleList
      selectedIds.value = withDefaultRoleIds(
        roleList
          .filter(role => detail.roles?.some(userRole => isSameRole(role, userRole)))
          .map(role => role.id)
          .filter((id): id is number => id != null)
      )
    } else {
      const [groupList, detail] = await Promise.all([
        api.listGroups(),
        api.getUserDetail(userId)
      ])
      groups.value = groupList
      selectedIds.value = groupList
        .filter(group => detail.groups?.some(userGroup => isSameGroup(group, userGroup)))
        .map(group => group.id)
        .filter((id): id is number => id != null)
    }
  } catch (error) {
    toast.add({
      title: '加载关联数据失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

async function onSave() {
  if (!props.user || saving.value) {
    return
  }

  saving.value = true
  try {
    if (props.mode === 'roles') {
      await api.setUserRoles(props.user.userId, withDefaultRoleIds(selectedIds.value))
      toast.add({ title: '用户角色已更新', color: 'success' })
    } else {
      await api.setUserGroups(props.user.userId, selectedIds.value)
      toast.add({ title: '用户组归属已更新', color: 'success' })
    }
    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: '保存失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    saving.value = false
  }
}

function withDefaultRoleIds(ids: number[]) {
  return Array.from(new Set([...ids, ...defaultRoleIds.value]))
}
</script>

<template>
  <UModal v-model:open="open" :title="modalTitle" :description="modalDesc">
    <template #body>
      <div class="space-y-4">
        <UFormField :label="mode === 'roles' ? '角色集合' : '用户组集合'">
          <USelectMenu
            v-model="selectedModel"
            multiple
            value-key="id"
            :items="options"
            :loading="loading"
            :search-input="{ placeholder: mode === 'roles' ? '搜索角色' : '搜索用户组', icon: 'i-lucide-search' }"
            :placeholder="mode === 'roles' ? '选择角色' : '选择用户组'"
            class="w-full"
          />
        </UFormField>

        <p v-if="mode === 'roles' && defaultRoleIds.length" class="text-xs text-muted">
          系统默认角色会自动保留，不可取消。
        </p>

        <div class="flex justify-end gap-2 pt-2">
          <UButton
            label="取消"
            color="neutral"
            variant="subtle"
            :disabled="saving"
            @click="open = false"
          />
          <UButton
            label="保存"
            :icon="mode === 'roles' ? 'i-lucide-shield-check' : 'i-lucide-network'"
            :loading="saving"
            :disabled="loading"
            @click="onSave"
          />
        </div>
      </div>
    </template>
  </UModal>
</template>
