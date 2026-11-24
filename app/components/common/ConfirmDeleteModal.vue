<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })

withDefaults(defineProps<{
  title: string
  description?: string
  alertTitle: string
  alertDescription?: string
  confirmLabel?: string
  loading?: boolean
}>(), {
  description: '此操作不可撤销，请确认后继续。',
  confirmLabel: '确认删除',
  loading: false
})

const emit = defineEmits<{
  confirm: []
}>()
</script>

<template>
  <UModal v-model:open="open" :title="title" :description="description">
    <template #body>
      <div class="space-y-4">
        <UAlert
          color="error"
          icon="i-lucide-triangle-alert"
          :title="alertTitle"
          :description="alertDescription"
        />

        <div class="flex justify-end gap-2">
          <UButton
            label="取消"
            color="neutral"
            variant="subtle"
            :disabled="loading"
            @click="open = false"
          />
          <UButton
            :label="confirmLabel"
            color="error"
            icon="i-lucide-trash-2"
            :loading="loading"
            @click="emit('confirm')"
          />
        </div>
      </div>
    </template>
  </UModal>
</template>
