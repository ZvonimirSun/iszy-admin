<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { useUserStore } from '##stores/user'

defineProps<{
  collapsed?: boolean
}>()

const colorMode = useColorMode()
const userStore = useUserStore()

const user = computed(() => {
  const profile = userStore.profile
  const label = getUserDisplayName(profile)
  const roleLabel = profile?.roles?.[0]?.alias || profile?.roles?.[0]?.name || '管理员'

  return {
    label,
    roleLabel,
    avatar: {
      alt: label
    }
  }
})

const items = computed<DropdownMenuItem[][]>(() => [[{
  type: 'label',
  label: user.value.label,
  avatar: user.value.avatar
}], [{
  label: '个人账号与安全',
  icon: 'i-lucide-user-cog',
  to: '/account'
}, {
  label: '系统信息',
  icon: 'i-lucide-sliders-horizontal',
  to: '/settings'
}], [{
  label: '外观',
  icon: 'i-lucide-sun-moon',
  children: [{
    label: '跟随系统',
    icon: 'i-lucide-monitor',
    type: 'checkbox',
    checked: colorMode.preference === 'system',
    onSelect(event: Event) {
      event.preventDefault()
      colorMode.preference = 'system'
    }
  }, {
    label: '浅色',
    icon: 'i-lucide-sun',
    type: 'checkbox',
    checked: colorMode.preference === 'light',
    onSelect(event: Event) {
      event.preventDefault()
      colorMode.preference = 'light'
    }
  }, {
    label: '深色',
    icon: 'i-lucide-moon',
    type: 'checkbox',
    checked: colorMode.preference === 'dark',
    onSelect(event: Event) {
      event.preventDefault()
      colorMode.preference = 'dark'
    }
  }]
}], [{
  label: '退出登录',
  icon: 'i-lucide-log-out',
  to: '/logout'
}]])
</script>

<template>
  <UDropdownMenu
    :items="items"
    :content="{ align: 'center', collisionPadding: 12 }"
    :ui="{ content: collapsed ? 'w-48' : 'w-(--reka-dropdown-menu-trigger-width)' }"
  >
    <UButton
      :avatar="user.avatar"
      :label="collapsed ? undefined : user.label"
      :trailing-icon="collapsed ? undefined : 'i-lucide-chevrons-up-down'"
      color="neutral"
      variant="ghost"
      block
      :square="collapsed"
      class="data-[state=open]:bg-elevated"
      :ui="{ trailingIcon: 'text-dimmed' }"
    />
  </UDropdownMenu>
</template>
