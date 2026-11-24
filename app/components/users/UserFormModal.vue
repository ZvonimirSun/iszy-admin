<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { PublicUser } from '@zvonimirsun/iszy-common'
import { REGEX_EMAIL, REGEX_MOBILE_PHONE } from '@zvonimirsun/iszy-common'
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

const isEdit = computed(() => !!props.user)

const optionalEmail = z.string().trim().refine(
  value => !value || REGEX_EMAIL.test(value),
  '请输入有效的邮箱地址'
)
const optionalMobile = z.string().trim().refine(
  value => !value || REGEX_MOBILE_PHONE.test(value),
  '请输入有效的手机号码'
)

const createSchema = z.object({
  userName: z.string().trim().min(1, '请输入用户名'),
  nickName: z.string().trim().min(1, '请输入昵称'),
  passwd: z.string().min(6, '初始密码至少 6 位'),
  email: optionalEmail,
  mobile: optionalMobile
})

const editSchema = z.object({
  userName: z.string().trim().optional(),
  nickName: z.string().trim().min(1, '请输入昵称'),
  passwd: z.string().optional(),
  email: optionalEmail,
  mobile: optionalMobile
})

type CreateSchema = z.output<typeof createSchema>
type EditSchema = z.output<typeof editSchema>

const activeSchema = computed(() => isEdit.value ? editSchema : createSchema)

const state = reactive({
  userName: '',
  nickName: '',
  passwd: '',
  email: '',
  mobile: ''
})

watch(
  [open, () => props.user],
  ([isOpen, target]) => {
    if (!isOpen) {
      return
    }
    if (target) {
      state.userName = target.userName
      state.nickName = target.nickName || ''
      state.passwd = ''
      state.email = target.email || ''
      state.mobile = target.mobile || ''
    } else {
      state.userName = ''
      state.nickName = ''
      state.passwd = ''
      state.email = ''
      state.mobile = ''
    }
  },
  { immediate: true }
)

async function onSubmit(event: FormSubmitEvent<CreateSchema | EditSchema>) {
  if (saving.value) {
    return
  }

  saving.value = true
  try {
    if (props.user) {
      await api.updateUser(props.user.userId, {
        nickName: event.data.nickName.trim(),
        email: event.data.email?.trim() || null,
        mobile: event.data.mobile?.trim() || null
      })
      toast.add({
        title: '用户资料已更新',
        description: `${event.data.nickName.trim()} 的资料已保存。`,
        color: 'success'
      })
    } else {
      const payload = event.data as CreateSchema
      const created = await api.createUser({
        userName: payload.userName.trim(),
        nickName: payload.nickName.trim(),
        passwd: payload.passwd,
        email: payload.email?.trim() || undefined,
        mobile: payload.mobile?.trim() || undefined
      })
      toast.add({
        title: '用户已创建',
        description: `${created?.nickName || event.data.nickName.trim()} 已创建并默认启用。`,
        color: 'success'
      })
    }

    open.value = false
    emit('saved')
  } catch (error) {
    toast.add({
      title: isEdit.value ? '更新用户失败' : '创建用户失败',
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
    :title="isEdit ? '编辑用户资料' : '新增用户'"
    :description="isEdit ? '修改用户的基础资料信息。如需修改密码请使用“设置新密码”。' : '创建一个新的系统账号，创建后自动处于启用状态。'"
  >
    <template #body>
      <UForm
        :schema="activeSchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField label="用户名" name="userName" :required="!isEdit">
          <UInput
            v-model="state.userName"
            placeholder="请输入登录用户名"
            :disabled="isEdit"
            class="w-full"
          />
        </UFormField>

        <UFormField label="昵称" name="nickName" required>
          <UInput v-model="state.nickName" placeholder="请输入显示昵称" class="w-full" />
        </UFormField>

        <UFormField
          v-if="!isEdit"
          label="初始密码"
          name="passwd"
          required
        >
          <UInput
            v-model="state.passwd"
            type="password"
            placeholder="至少 6 位字符"
            autocomplete="new-password"
            class="w-full"
          />
        </UFormField>

        <UFormField label="邮箱" name="email">
          <UInput
            v-model="state.email"
            type="email"
            placeholder="可选，例如 name@example.com"
            class="w-full"
          />
        </UFormField>

        <UFormField label="手机号" name="mobile">
          <UInput v-model="state.mobile" placeholder="可选" class="w-full" />
        </UFormField>

        <p v-if="isEdit" class="text-xs text-muted">
          提示：留空邮箱或手机号将清空该用户的对应绑定。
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
            :label="isEdit ? '保存资料' : '创建用户'"
            type="submit"
            :loading="saving"
          />
        </div>
      </UForm>
    </template>
  </UModal>
</template>
