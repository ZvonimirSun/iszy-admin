<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { RawPrivilege } from '@zvonimirsun/iszy-common'
import * as z from 'zod'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  privilege?: RawPrivilege | null
}>()

const emit = defineEmits<{
  saved: []
}>()

const toast = useToast()
const api = useRbacApi()
const saving = ref(false)

const isEdit = computed(() => !!props.privilege)

const schema = z.object({
  type: z.string().trim().min(1, '请输入权限标识')
})

type Schema = z.output<typeof schema>

const state = reactive({
  type: ''
})

watch(
  [open, () => props.privilege],
  ([isOpen, target]) => {
    if (!isOpen) {
      return
    }
    state.type = target?.type || ''
  },
  { immediate: true }
)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  if (saving.value) {
    return
  }

  saving.value = true
  try {
    const payload = { type: event.data.type.trim() }
    if (props.privilege?.id) {
      await api.updatePrivilege(props.privilege.id, payload)
      toast.add({ title: '权限点已更新', color: 'success' })
    } else {
      await api.createPrivilege(payload)
      toast.add({ title: '权限点已创建', color: 'success' })
    }
    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: isEdit.value ? '更新权限点失败' : '创建权限点失败',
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
    :title="isEdit ? '编辑权限点' : '新增权限点'"
    description="建议使用“资源:动作”格式（如 user:read），便于按资源前缀分组筛选。"
  >
    <template #body>
      <UForm
        :schema="schema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField label="权限标识" name="type" required>
          <UInput v-model="state.type" placeholder="例如：user:read" class="w-full" />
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
            :label="isEdit ? '保存权限点' : '创建权限点'"
            type="submit"
            :loading="saving"
          />
        </div>
      </UForm>
    </template>
  </UModal>
</template>
