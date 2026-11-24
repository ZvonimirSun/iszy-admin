import { createSharedComposable } from '@vueuse/core'

function _useDashboard() {
  const router = useRouter()

  const shortcuts: Record<string, () => void> = {}
  for (const item of ADMIN_NAV_ITEMS) {
    if (item.shortcut) {
      shortcuts[item.shortcut] = () => {
        void router.push(item.to)
      }
    }
  }

  defineShortcuts(shortcuts)

  return {}
}

export const useDashboard = createSharedComposable(_useDashboard)
