export interface AdminNavItem {
  label: string
  icon: string
  to: string
  shortcut?: string
  group: 'rbac' | 'system'
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    label: '工作台',
    icon: 'i-lucide-layout-dashboard',
    to: '/',
    shortcut: 'g-h',
    group: 'rbac'
  },
  {
    label: '用户管理',
    icon: 'i-lucide-users',
    to: '/users',
    shortcut: 'g-u',
    group: 'rbac'
  },
  {
    label: '角色管理',
    icon: 'i-lucide-shield-check',
    to: '/roles',
    shortcut: 'g-r',
    group: 'rbac'
  },
  {
    label: '用户组管理',
    icon: 'i-lucide-network',
    to: '/groups',
    shortcut: 'g-g',
    group: 'rbac'
  },
  {
    label: '权限管理',
    icon: 'i-lucide-key-round',
    to: '/permissions',
    shortcut: 'g-p',
    group: 'rbac'
  },
  {
    label: '个人账号',
    icon: 'i-lucide-user-cog',
    to: '/account',
    shortcut: 'g-a',
    group: 'system'
  },
  {
    label: '系统信息',
    icon: 'i-lucide-sliders-horizontal',
    to: '/settings',
    shortcut: 'g-s',
    group: 'system'
  }
]
