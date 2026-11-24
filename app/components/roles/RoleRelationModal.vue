<script setup lang="ts">
import type { RawGroup, RawPrivilege, RawRole } from '@zvonimirsun/iszy-common'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  role?: RawRole | null
  mode: 'privileges' | 'groups'
}>()

const emit = defineEmits<{
  saved: []
}>()

const toast = useToast()
const api = useRbacApi()

const loading = ref(false)
const saving = ref(false)
const selectedIds = ref<number[]>([])
const privileges = ref<RawPrivilege[]>([])
const groups = ref<RawGroup[]>([])

const options = computed(() => {
  if (props.mode === 'privileges') {
    return privileges.value
      .filter(item => item.id != null)
      .map(item => ({
        id: item.id!,
        label: item.type,
        description: `${getPrivilegeNamespace(item.type)} · #${item.id}`
      }))
  }

  return flattenGroupTree(groups.value)
    .filter(item => item.id != null)
    .map(item => ({
      id: item.id!,
      label: `${'— '.repeat(item.depth)}${item.alias || item.name}`,
      description: item.name
    }))
})

const modalMeta = computed(() => {
  const roleName = props.role?.alias || props.role?.name || '该角色'
  if (props.mode === 'privileges') {
    return {
      title: '角色授权',
      description: `为角色「${roleName}」分配可访问的权限点集合。`,
      fieldLabel: '权限点集合',
      placeholder: '选择权限点',
      searchPlaceholder: '搜索权限标识',
      icon: 'i-lucide-key-round'
    }
  }
  return {
    title: '绑定用户组',
    description: `为角色「${roleName}」配置关联的用户组。`,
    fieldLabel: '用户组集合',
    placeholder: '选择用户组',
    searchPlaceholder: '搜索用户组',
    icon: 'i-lucide-network'
  }
})

watch(
  [open, () => props.role?.id, () => props.mode],
  async ([isOpen, roleId]) => {
    if (!isOpen || !roleId || !props.role) {
      return
    }
    await loadRelations(props.role)
  },
  { immediate: true }
)

async function loadRelations(role: RawRole) {
  if (!role.id) {
    return
  }

  loading.value = true
  selectedIds.value = []

  try {
    if (props.mode === 'privileges') {
      const [detail, privilegeList] = await Promise.all([
        api.getRoleDetail(role.id),
        api.listPrivileges()
      ])
      privileges.value = privilegeList
      selectedIds.value = detail.privileges
        ?.map(item => item.id)
        .filter((id): id is number => id != null) ?? []
    } else {
      const groupList = await api.listGroups()
      groups.value = groupList
      selectedIds.value = groupList
        .filter(group => group.roles?.some(groupRole => isSameRole(role, groupRole)))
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
  if (!props.role?.id || saving.value) {
    return
  }

  saving.value = true
  try {
    if (props.mode === 'privileges') {
      await api.setRolePrivileges(props.role.id, selectedIds.value)
      toast.add({ title: '角色权限已更新', color: 'success' })
    } else {
      await api.setRoleGroups(props.role.id, selectedIds.value)
      toast.add({ title: '角色关联用户组已更新', color: 'success' })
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
</script>

<template>
  <UModal
    v-model:open="open"
    :title="modalMeta.title"
    :description="modalMeta.description"
  >
    <template #body>
      <div class="space-y-4">
        <UFormField :label="modalMeta.fieldLabel">
          <USelectMenu
            v-model="selectedIds"
            multiple
            value-key="id"
            :items="options"
            :loading="loading"
            :search-input="{ placeholder: modalMeta.searchPlaceholder, icon: 'i-lucide-search' }"
            :placeholder="modalMeta.placeholder"
            class="w-full"
          />
        </UFormField>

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
            :icon="modalMeta.icon"
            :loading="saving"
            :disabled="loading"
            @click="onSave"
          />
        </div>
      </div>
    </template>
  </UModal>
</template>
