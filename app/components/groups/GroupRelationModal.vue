<script setup lang="ts">
import type { RawGroup, RawRole } from '@zvonimirsun/iszy-common'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  group?: RawGroup | null
}>()

const emit = defineEmits<{
  saved: []
}>()

const toast = useToast()
const api = useRbacApi()

const loading = ref(false)
const saving = ref(false)
const selectedIds = ref<number[]>([])
const roles = ref<RawRole[]>([])

const options = computed(() => roles.value
  .filter(role => role.id != null)
  .map(role => ({
    id: role.id!,
    label: role.alias || role.name,
    description: role.desc || role.name
  })))

const description = computed(() => {
  const groupName = props.group?.alias || props.group?.name || '该用户组'
  return `为用户组「${groupName}」配置关联角色，组成员将自动继承这些角色。`
})

watch(
  [open, () => props.group?.id],
  async ([isOpen, groupId]) => {
    if (!isOpen || !groupId) {
      return
    }
    await loadRelations(groupId)
  },
  { immediate: true }
)

async function loadRelations(groupId: number) {
  loading.value = true
  selectedIds.value = []

  try {
    const [detail, roleList] = await Promise.all([
      api.getGroupDetail(groupId),
      api.listRoles()
    ])
    roles.value = roleList
    selectedIds.value = detail.roles
      ?.map(role => role.id)
      .filter((id): id is number => id != null) ?? []
  } catch (error) {
    toast.add({
      title: '加载关联角色失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

async function onSave() {
  if (!props.group?.id || saving.value) {
    return
  }

  saving.value = true
  try {
    await api.setGroupRoles(props.group.id, selectedIds.value)
    toast.add({ title: '用户组角色已更新', color: 'success' })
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
    title="绑定用户组角色"
    :description="description"
  >
    <template #body>
      <div class="space-y-4">
        <UFormField label="角色集合">
          <USelectMenu
            v-model="selectedIds"
            multiple
            value-key="id"
            :items="options"
            :loading="loading"
            :search-input="{ placeholder: '搜索角色', icon: 'i-lucide-search' }"
            placeholder="选择角色"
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
            icon="i-lucide-shield-check"
            :loading="saving"
            :disabled="loading"
            @click="onSave"
          />
        </div>
      </div>
    </template>
  </UModal>
</template>
