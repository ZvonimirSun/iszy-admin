<script setup lang="ts">
import type { PublicUser } from '@zvonimirsun/iszy-common'
import { UserStatus } from '@zvonimirsun/iszy-common'
import { useUserStore } from '##stores/user'

const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  userId?: number | null
}>()

const emit = defineEmits<{
  edit: [user: PublicUser]
  password: [user: PublicUser]
  assignRoles: [user: PublicUser]
  assignGroups: [user: PublicUser]
  toggleStatus: [user: PublicUser, action: 'activate' | 'ban']
}>()

const toast = useToast()
const api = useRbacApi()
const userStore = useUserStore()

const loading = ref(false)
const detail = ref<PublicUser>()

const isSelf = computed(() => detail.value != null && userStore.profile?.userId === detail.value.userId)

watch(
  [open, () => props.userId],
  async ([isOpen, id]) => {
    if (!isOpen || !id) {
      return
    }
    await fetchDetail(id)
  },
  { immediate: true }
)

async function fetchDetail(id: number) {
  loading.value = true
  try {
    detail.value = await api.getUserDetail(id)
  } catch (error) {
    toast.add({
      title: '加载用户详情失败',
      description: getApiErrorMessage(error),
      color: 'error'
    })
  } finally {
    loading.value = false
  }
}

const thirdPartyBindings = computed(() => {
  const user = detail.value
  return [
    { label: 'GitHub', icon: 'i-simple-icons-github', bound: !!user?.github },
    { label: 'Linux Do', icon: 'i-iszy-auth-linuxdo', bound: !!user?.linuxdo },
    { label: 'SSO', icon: 'i-lucide-shield-check', bound: !!user?.sso }
  ]
})

const groupedPrivileges = computed(() => {
  const map = new Map<string, string[]>()
  for (const privilege of detail.value?.privileges ?? []) {
    const ns = getPrivilegeNamespace(privilege.type)
    const list = map.get(ns) ?? []
    list.push(privilege.type)
    map.set(ns, list)
  }
  return Array.from(map.entries())
})

defineExpose({
  refresh: () => {
    if (props.userId) {
      return fetchDetail(props.userId)
    }
  }
})
</script>

<template>
  <USlideover
    v-model:open="open"
    :title="detail ? getUserDisplayName(detail) : '用户详情'"
    :description="detail ? `用户 ID #${detail.userId} · 用户名 ${detail.userName}` : '查看用户资料与最终生效权限'"
  >
    <template #body>
      <div v-if="loading" class="space-y-3 py-8 text-center text-sm text-muted">
        正在加载用户权限详情...
      </div>

      <div v-else-if="detail" class="space-y-6">
        <div class="flex flex-wrap gap-2">
          <UButton
            label="编辑资料"
            icon="i-lucide-pencil"
            size="sm"
            color="neutral"
            variant="outline"
            @click="emit('edit', detail)"
          />
          <UButton
            label="设置新密码"
            icon="i-lucide-key-round"
            size="sm"
            color="neutral"
            variant="outline"
            @click="emit('password', detail)"
          />
          <UButton
            label="分配角色"
            icon="i-lucide-shield-plus"
            size="sm"
            color="neutral"
            variant="outline"
            @click="emit('assignRoles', detail)"
          />
          <UButton
            label="分配用户组"
            icon="i-lucide-network"
            size="sm"
            color="neutral"
            variant="outline"
            @click="emit('assignGroups', detail)"
          />
          <UButton
            v-if="detail.status !== UserStatus.ENABLED"
            label="激活账号"
            icon="i-lucide-check-circle"
            size="sm"
            color="success"
            variant="subtle"
            @click="emit('toggleStatus', detail, 'activate')"
          />
          <UButton
            v-if="detail.status !== UserStatus.DISABLED && !isSelf"
            label="禁用账号"
            icon="i-lucide-ban"
            size="sm"
            color="warning"
            variant="subtle"
            @click="emit('toggleStatus', detail, 'ban')"
          />
        </div>

        <UCard variant="subtle" :ui="{ body: 'space-y-3 p-4' }">
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">账号状态</span>
            <UBadge :color="getUserStatusMeta(detail.status).color" variant="subtle">
              {{ getUserStatusMeta(detail.status).label }}
            </UBadge>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">用户名</span>
            <span class="font-medium text-highlighted">{{ detail.userName }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">昵称</span>
            <span class="font-medium text-highlighted">{{ detail.nickName || '-' }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">邮箱</span>
            <span class="break-all text-highlighted">{{ detail.email || '未绑定' }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">手机号</span>
            <span class="text-highlighted">{{ detail.mobile || '未绑定' }}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <span class="text-muted">创建 / 更新人</span>
            <span class="font-mono text-xs text-muted">
              #{{ detail.createBy ?? '-' }} / #{{ detail.updateBy ?? '-' }}
            </span>
          </div>
        </UCard>

        <div class="space-y-2">
          <h3 class="text-sm font-semibold text-highlighted">
            第三方身份绑定
          </h3>
          <div class="flex flex-wrap gap-2">
            <UBadge
              v-for="item in thirdPartyBindings"
              :key="item.label"
              :color="item.bound ? 'success' : 'neutral'"
              :variant="item.bound ? 'subtle' : 'outline'"
              :icon="item.icon"
            >
              {{ item.label }}：{{ item.bound ? '已绑定' : '未绑定' }}
            </UBadge>
          </div>
        </div>

        <div class="space-y-2">
          <h3 class="text-sm font-semibold text-highlighted">
            有效角色（{{ detail.roles?.length ?? 0 }}）
          </h3>
          <div v-if="detail.roles?.length" class="flex flex-wrap gap-1.5">
            <UBadge
              v-for="role in detail.roles"
              :key="role.id ?? role.name"
              color="primary"
              variant="subtle"
            >
              {{ role.alias || role.name }}
            </UBadge>
          </div>
          <p v-else class="text-sm text-muted">
            暂未关联角色
          </p>
        </div>

        <div class="space-y-2">
          <h3 class="text-sm font-semibold text-highlighted">
            所属用户组（{{ detail.groups?.length ?? 0 }}）
          </h3>
          <div v-if="detail.groups?.length" class="flex flex-wrap gap-1.5">
            <UBadge
              v-for="group in detail.groups"
              :key="group.id ?? group.name"
              color="neutral"
              variant="subtle"
            >
              {{ group.alias || group.name }}
            </UBadge>
          </div>
          <p v-else class="text-sm text-muted">
            暂未加入用户组
          </p>
        </div>

        <div class="space-y-2">
          <h3 class="text-sm font-semibold text-highlighted">
            生效权限点（{{ detail.privileges?.length ?? 0 }}）
          </h3>
          <div v-if="groupedPrivileges.length" class="space-y-3">
            <div
              v-for="[namespace, list] in groupedPrivileges"
              :key="namespace"
              class="rounded-md border border-default p-3"
            >
              <p class="mb-2 text-xs font-medium text-muted">
                {{ namespace }}
              </p>
              <div class="flex flex-wrap gap-1.5">
                <UBadge
                  v-for="code in list"
                  :key="code"
                  color="neutral"
                  variant="outline"
                >
                  {{ code }}
                </UBadge>
              </div>
            </div>
          </div>
          <p v-else class="text-sm text-muted">
            暂无关联权限点
          </p>
        </div>
      </div>
    </template>
  </USlideover>
</template>
