<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { PublicUser } from '@zvonimirsun/iszy-common'
import * as z from 'zod'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  user?: PublicUser | null
}>()

const emit = defineEmits<{
  saved: []
}>()

const toast = useToast()
const api = useRbacApi()
const saving = ref(false)

const schema = z.object({
  passwd: z.string().min(6, '新密码至少 6 位'),
  confirmPasswd: z.string().min(1, '请再次输入新密码')
}).refine(data => data.passwd === data.confirmPasswd, {
  message: '两次输入的新密码不一致',
  path: ['confirmPasswd']
})

type Schema = z.output<typeof schema>

const state = reactive({
  passwd: '',
  confirmPasswd: ''
})

watch(open, (isOpen) => {
  if (isOpen) {
    state.passwd = ''
    state.confirmPasswd = ''
  }
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  if (!props.user || saving.value) {
    return
  }

  saving.value = true
  try {
    await api.updateUser(props.user.userId, {
      passwd: event.data.passwd
    })
    toast.add({
      title: '新密码已设置',
      description: `已为 ${getUserDisplayName(props.user)} 设置新的登录密码。`,
      color: 'success'
    })
    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: '设置密码失败',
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
    title="设置新密码"
    description="由管理员直接为该账号设置新的登录密码。"
  >
    <template #body>
      <div class="space-y-4">
        <UAlert
          v-if="user"
          color="warning"
          variant="subtle"
          icon="i-lucide-key-round"
          :title="`目标账号：${getUserDisplayName(user)}`"
          :description="`用户 ID #${user.userId} · 用户名 ${user.userName}`"
        />

        <UForm
          :schema="schema"
          :state="state"
          class="space-y-4"
          @submit="onSubmit"
        >
          <UFormField label="新密码" name="passwd" required>
            <UInput
              v-model="state.passwd"
              type="password"
              placeholder="请输入至少 6 位新密码"
              autocomplete="new-password"
              class="w-full"
            />
          </UFormField>

          <UFormField label="确认新密码" name="confirmPasswd" required>
            <UInput
              v-model="state.confirmPasswd"
              type="password"
              placeholder="请再次输入新密码"
              autocomplete="new-password"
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
              label="确认设置"
              icon="i-lucide-key-round"
              type="submit"
              :loading="saving"
            />
          </div>
        </UForm>
      </div>
    </template>
  </UModal>
</template>
