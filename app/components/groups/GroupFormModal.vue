<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { RawGroup } from '@zvonimirsun/iszy-common'
import * as z from 'zod'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  group?: RawGroup | null
  groups: RawGroup[]
  defaultParentId?: number | null
}>()

const emit = defineEmits<{
  saved: []
}>()

const toast = useToast()
const api = useRbacApi()
const saving = ref(false)

const isEdit = computed(() => !!props.group)

const schema = z.object({
  name: z.string().trim().min(1, '请输入用户组标识'),
  alias: z.string().trim().min(1, '请输入用户组名称'),
  parentId: z.number().optional()
})

type Schema = z.output<typeof schema>

const state = reactive<{
  name: string
  alias: string
  parentId: number | undefined
}>({
  name: '',
  alias: '',
  parentId: undefined
})

const parentOptions = computed(() => {
  const excludedIds = new Set<number>()
  if (props.group?.id != null) {
    excludedIds.add(props.group.id)
    for (const id of getDescendantGroupIds(props.groups, props.group.id)) {
      excludedIds.add(id)
    }
  }

  return flattenGroupTree(props.groups)
    .filter(item => item.id != null && !excludedIds.has(item.id))
    .map(item => ({
      id: item.id!,
      label: `${'— '.repeat(item.depth)}${item.alias || item.name}`,
      description: `#${item.id} · ${item.name}`
    }))
})

watch(
  [open, () => props.group, () => props.defaultParentId],
  ([isOpen, target, defaultParentId]) => {
    if (!isOpen) {
      return
    }
    if (target) {
      state.name = target.name
      state.alias = target.alias || ''
      state.parentId = target.parentId ?? undefined
    } else {
      state.name = ''
      state.alias = ''
      state.parentId = defaultParentId ?? undefined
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
    if (props.group?.id) {
      await api.updateGroup(props.group.id, {
        name: event.data.name.trim(),
        alias: event.data.alias.trim(),
        parentId: event.data.parentId ?? null
      })
      toast.add({ title: '用户组已更新', color: 'success' })
    } else {
      await api.createGroup({
        name: event.data.name.trim(),
        alias: event.data.alias.trim(),
        parentId: event.data.parentId ?? undefined
      })
      toast.add({ title: '用户组已创建', color: 'success' })
    }

    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: isEdit.value ? '更新用户组失败' : '创建用户组失败',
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
    :title="isEdit ? '编辑用户组' : '新增用户组'"
    description="配置用户组标识、名称与上级分组，用于组织架构与批量授权。"
  >
    <template #body>
      <UForm
        :schema="schema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField label="用户组标识" name="name" required>
          <UInput v-model="state.name" placeholder="例如：ops_team" class="w-full" />
        </UFormField>

        <UFormField label="用户组名称" name="alias" required>
          <UInput v-model="state.alias" placeholder="例如：运营团队" class="w-full" />
        </UFormField>

        <UFormField label="上级用户组" name="parentId" hint="留空表示顶级用户组">
          <div class="flex items-center gap-2">
            <USelectMenu
              v-model="state.parentId"
              value-key="id"
              :items="parentOptions"
              :search-input="{ placeholder: '搜索上级用户组', icon: 'i-lucide-search' }"
              placeholder="无（顶级用户组）"
              class="w-full"
            />
            <UButton
              v-if="state.parentId != null"
              icon="i-lucide-x"
              color="neutral"
              variant="ghost"
              aria-label="清空上级用户组"
              @click="state.parentId = undefined"
            />
          </div>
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
            :label="isEdit ? '保存用户组' : '创建用户组'"
            type="submit"
            :loading="saving"
          />
        </div>
      </UForm>
    </template>
  </UModal>
</template>
