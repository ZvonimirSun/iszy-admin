<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { RawRole } from '@zvonimirsun/iszy-common'
import * as z from 'zod'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  role?: RawRole | null
}>()

const emit = defineEmits<{
  saved: []
}>()

const toast = useToast()
const api = useRbacApi()
const saving = ref(false)

const isEdit = computed(() => !!props.role)
const builtIn = computed(() => isBuiltInRole(props.role))

const schema = z.object({
  name: z.string().trim().min(1, '请输入角色标识'),
  alias: z.string().trim().min(1, '请输入角色名称'),
  desc: z.string().trim().optional()
})

type Schema = z.output<typeof schema>

const state = reactive({
  name: '',
  alias: '',
  desc: ''
})

watch(
  [open, () => props.role],
  ([isOpen, target]) => {
    if (!isOpen) {
      return
    }
    if (target) {
      state.name = target.name
      state.alias = target.alias || ''
      state.desc = target.desc || ''
    } else {
      state.name = ''
      state.alias = ''
      state.desc = ''
    }
  },
  { immediate: true }
)

async function onSubmit(event: FormSubmitEvent<Schema>) {
  if (saving.value) {
    return
  }

  saving.value = true
  try {
    if (props.role?.id) {
      await api.updateRole(props.role.id, {
        ...(builtIn.value ? {} : { name: event.data.name.trim() }),
        alias: event.data.alias.trim(),
        desc: event.data.desc?.trim() || undefined
      })
      toast.add({ title: '角色已更新', color: 'success' })
    } else {
      await api.createRole({
        name: event.data.name.trim(),
        alias: event.data.alias.trim(),
        desc: event.data.desc?.trim() || undefined
      })
      toast.add({ title: '角色已创建', color: 'success' })
    }
    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: isEdit.value ? '更新角色失败' : '创建角色失败',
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
    :title="isEdit ? '编辑角色' : '新增角色'"
    :description="builtIn ? '内置角色仅支持调整显示名称与说明，角色标识不可修改。' : '配置角色的唯一标识、显示名称和职责说明。'"
  >
    <template #body>
      <UForm
        :schema="schema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField label="角色标识" name="name" required>
          <UInput
            v-model="state.name"
            placeholder="例如：ops_admin"
            :disabled="builtIn"
            class="w-full"
          />
        </UFormField>

        <UFormField label="角色名称" name="alias" required>
          <UInput v-model="state.alias" placeholder="例如：运营管理员" class="w-full" />
        </UFormField>

        <UFormField label="角色说明" name="desc">
          <UTextarea v-model="state.desc" placeholder="描述该角色的职责范围（可选）" class="w-full" />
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
            :label="isEdit ? '保存角色' : '创建角色'"
            type="submit"
            :loading="saving"
          />
        </div>
      </UForm>
    </template>
  </UModal>
</template>
