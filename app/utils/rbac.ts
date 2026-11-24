import type { PublicUser, RawGroup, RawRole } from '@zvonimirsun/iszy-common'
import { RoleEnum, UserStatus } from '@zvonimirsun/iszy-common'

const ADMIN_ROLE_NAMES = new Set<string>([RoleEnum.ADMIN, RoleEnum.SUPERADMIN])

export function hasAdminAccess(user?: Pick<PublicUser, 'roles'> | null): boolean {
  return user?.roles?.some(role => ADMIN_ROLE_NAMES.has(role.name)) ?? false
}

export function isSuperAdmin(user?: Pick<PublicUser, 'roles'> | null): boolean {
  return user?.roles?.some(role => role.name === RoleEnum.SUPERADMIN) ?? false
}

export interface UserStatusMeta {
  label: string
  color: 'success' | 'warning' | 'neutral'
  icon: string
}

export const USER_STATUS_META: Record<UserStatus, UserStatusMeta> = {
  [UserStatus.ENABLED]: {
    label: '启用',
    color: 'success',
    icon: 'i-lucide-check-circle'
  },
  [UserStatus.DEACTIVATED]: {
    label: '待激活',
    color: 'warning',
    icon: 'i-lucide-clock-3'
  },
  [UserStatus.DISABLED]: {
    label: '已禁用',
    color: 'neutral',
    icon: 'i-lucide-ban'
  }
}

export const USER_STATUS_FILTER_ITEMS = [
  { label: '全部状态', value: 'all' },
  { label: '启用', value: UserStatus.ENABLED },
  { label: '待激活', value: UserStatus.DEACTIVATED },
  { label: '已禁用', value: UserStatus.DISABLED }
] as const

export function getUserStatusMeta(status?: number): UserStatusMeta {
  if (status != null && status in USER_STATUS_META) {
    return USER_STATUS_META[status as UserStatus]
  }
  return {
    label: '未知',
    color: 'neutral',
    icon: 'i-lucide-help-circle'
  }
}

export function getUserDisplayName(user?: Pick<PublicUser, 'nickName' | 'userName'> | null): string {
  if (!user) {
    return '未知用户'
  }
  return user.nickName || user.userName
}

export function isSameRole(a: RawRole, b: RawRole): boolean {
  return (a.id != null && b.id != null && a.id === b.id) || a.name === b.name
}

export function isSameGroup(a: RawGroup, b: RawGroup): boolean {
  return (a.id != null && b.id != null && a.id === b.id) || a.name === b.name
}

export function isBuiltInRole(role?: RawRole | null): boolean {
  return role?.isBuiltIn === true
}

export function isDefaultRole(role?: RawRole | null): boolean {
  return role?.isDefault === true
}

export interface FlattenedGroup extends RawGroup {
  depth: number
  parentLabel?: string
  childCount: number
}

export function flattenGroupTree(groups: RawGroup[]): FlattenedGroup[] {
  const byId = new Map<number, RawGroup>()
  const childrenMap = new Map<number | null, RawGroup[]>()

  for (const group of groups) {
    if (group.id != null) {
      byId.set(group.id, group)
    }
  }

  for (const group of groups) {
    const parentKey = group.parentId != null && byId.has(group.parentId) ? group.parentId : null
    const list = childrenMap.get(parentKey) ?? []
    list.push(group)
    childrenMap.set(parentKey, list)
  }

  const result: FlattenedGroup[] = []
  const visited = new Set<number>()

  const walk = (nodes: RawGroup[], depth: number) => {
    for (const node of nodes) {
      if (node.id != null) {
        if (visited.has(node.id)) {
          continue
        }
        visited.add(node.id)
      }

      const parent = node.parentId != null ? byId.get(node.parentId) : undefined
      const children = node.id != null ? (childrenMap.get(node.id) ?? []) : []

      result.push({
        ...node,
        depth,
        parentLabel: parent ? (parent.alias || parent.name) : undefined,
        childCount: children.length
      })

      if (children.length) {
        walk(children, depth + 1)
      }
    }
  }

  walk(childrenMap.get(null) ?? [], 0)

  // Append any remaining nodes (e.g. cyclic references in dirty data) so nothing is hidden
  for (const group of groups) {
    if (group.id == null || !visited.has(group.id)) {
      const parent = group.parentId != null ? byId.get(group.parentId) : undefined
      result.push({
        ...group,
        depth: 0,
        parentLabel: parent ? (parent.alias || parent.name) : undefined,
        childCount: group.id != null ? (childrenMap.get(group.id)?.length ?? 0) : 0
      })
    }
  }

  return result
}

export function getDescendantGroupIds(groups: RawGroup[], rootId: number): Set<number> {
  const childrenMap = new Map<number, number[]>()
  for (const group of groups) {
    if (group.id != null && group.parentId != null) {
      const list = childrenMap.get(group.parentId) ?? []
      list.push(group.id)
      childrenMap.set(group.parentId, list)
    }
  }

  const descendants = new Set<number>()
  const queue = [...(childrenMap.get(rootId) ?? [])]
  while (queue.length) {
    const current = queue.shift()!
    if (descendants.has(current)) {
      continue
    }
    descendants.add(current)
    const next = childrenMap.get(current)
    if (next) {
      queue.push(...next)
    }
  }

  return descendants
}

export function getPrivilegeNamespace(type: string): string {
  const trimmed = type.trim()
  const match = /^([^:./]+)[:./]/.exec(trimmed)
  return match?.[1] || '通用'
}
