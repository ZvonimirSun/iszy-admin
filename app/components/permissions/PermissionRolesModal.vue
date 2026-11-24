<script setup lang="ts">
import type { RawPrivilege, RawRole } from '@zvonimirsun/iszy-common'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  privilege?: RawPrivilege | null
}>()

const emit = defineEmits<{
  saved: []
}>()

const toast = useToast()
const api = useRbacApi()

const loading = ref(false)
const saving = ref(false)
const roles = ref<RawRole[]>([])
const selectedRoleIds = ref<number[]>([])

const roleOptions = computed(() => roles.value
  .filter(role => role.id != null)
  .map(role => ({
    id: role.id!,
    label: role.alias || role.name,
    description: role.desc || role.name
  })))

watch(
  [open, () => props.privilege?.id],
  async ([isOpen, privilegeId]) => {
    if (!isOpen || !privilegeId) {
      return
    }
    await loadRoles(privilegeId)
  },
  { immediate: true }
)

async function loadRoles(privilegeId: number) {
  loading.value = true
  selectedRoleIds.value = []
  try {
    const roleList = await api.listRoles()
    roles.value = roleList
    selectedRoleIds.value = roleList
      .filter(role => role.privileges?.some(item => item.id === privilegeId))
      .map(role => role.id)
      .filter((id): id is number => id != null)
  } catch (error) {
    toast.add({
      title: '加载角色列表失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

async function onSave() {
  if (!props.privilege?.id || saving.value) {
    return
  }

  saving.value = true
  try {
    await api.setPrivilegeRoles(props.privilege.id, selectedRoleIds.value)
    toast.add({ title: '引用角色已更新', color: 'success' })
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
    title="绑定引用角色"
    :description="privilege ? `配置拥有「${privilege.type}」权限点的角色集合。` : ''"
  >
    <template #body>
      <div class="space-y-4">
        <UFormField label="角色集合">
          <USelectMenu
            v-model="selectedRoleIds"
            multiple
            value-key="id"
            :items="roleOptions"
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
            label="保存角色"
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
