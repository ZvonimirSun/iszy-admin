import type {
  CreateUser,
  MinimalUser,
  PublicUser,
  RawGroup,
  RawPrivilege,
  RawRole,
  ResultDto
} from '@zvonimirsun/iszy-common'

export interface PageResult<T> {
  items: T[]
  total: number
  pageIndex: number
  pageSize: number
}

export interface RbacStats {
  users: {
    total: number
    enabled: number
    deactivated: number
    disabled: number
  }
  roles: number
  groups: number
  privileges: number
}

export interface UpdateUserPayload {
  nickName?: string
  email?: string | null
  mobile?: string | null
  passwd?: string
}

export interface RolePayload {
  name: string
  alias: string
  desc?: string
}

export interface GroupPayload {
  name: string
  alias: string
  parentId?: number | null
}

export interface PrivilegePayload {
  type: string
}

export function useRbacApi() {
  async function getUsersPage(params: {
    pageIndex?: number
    pageSize?: number
    keyword?: string
    status?: number
  } = {}): Promise<PageResult<PublicUser>> {
    const res = await $fetch<ResultDto<PageResult<PublicUser>>>('/api/user/page', {
      query: params
    })
    return assertApiSuccess(res, '获取用户列表失败') ?? {
      items: [],
      total: 0,
      pageIndex: params.pageIndex ?? 1,
      pageSize: params.pageSize ?? 20
    }
  }

  async function getRbacStats(): Promise<RbacStats> {
    const res = await $fetch<ResultDto<RbacStats>>('/api/user/stats')
    return assertApiSuccess(res, '获取统计信息失败') ?? {
      users: { total: 0, enabled: 0, deactivated: 0, disabled: 0 },
      roles: 0,
      groups: 0,
      privileges: 0
    }
  }

  async function searchUsersByName(keyword: string, options: {
    limit?: number
    includeDisabled?: boolean
  } = {}): Promise<MinimalUser[]> {
    const res = await $fetch<ResultDto<MinimalUser[]>>('/api/user/search', {
      query: {
        keyword,
        limit: options.limit ?? 20,
        includeDisabled: options.includeDisabled ?? true
      }
    })
    return assertApiSuccess(res, '搜索用户失败') ?? []
  }

  async function getUserDetail(userId: number): Promise<PublicUser> {
    const res = await $fetch<ResultDto<PublicUser>>(`/api/user/${userId}`)
    const data = assertApiSuccess(res, '获取用户详情失败')
    if (!data) {
      throw new Error('未找到用户详情')
    }
    return data
  }

  async function createUser(payload: CreateUser): Promise<PublicUser | undefined> {
    const res = await $fetch<ResultDto<PublicUser>>('/api/user', {
      method: 'POST',
      body: payload
    })
    return assertApiSuccess(res, '创建用户失败')
  }

  async function updateUser(userId: number, payload: UpdateUserPayload): Promise<PublicUser | undefined> {
    const res = await $fetch<ResultDto<PublicUser>>(`/api/user/${userId}`, {
      method: 'PUT',
      body: payload
    })
    return assertApiSuccess(res, '更新用户失败')
  }

  async function activateUser(userId: number): Promise<void> {
    const res = await $fetch<ResultDto<boolean>>('/api/user/activate', {
      method: 'PUT',
      query: { id: userId }
    })
    assertApiSuccess(res, '激活用户失败')
  }

  async function banUser(userId: number): Promise<void> {
    const res = await $fetch<ResultDto<boolean>>('/api/user/ban', {
      method: 'PUT',
      query: { id: userId }
    })
    assertApiSuccess(res, '禁用用户失败')
  }

  async function deleteUser(userId: number): Promise<void> {
    const res = await $fetch<ResultDto<boolean>>(`/api/user/${userId}`, {
      method: 'DELETE'
    })
    assertApiSuccess(res, '删除用户失败')
  }

  async function setUserRoles(userId: number, roleIds: number[]): Promise<PublicUser | undefined> {
    const res = await $fetch<ResultDto<PublicUser>>(`/api/user/${userId}/roles`, {
      method: 'PUT',
      body: { roleIds }
    })
    return assertApiSuccess(res, '更新用户角色失败')
  }

  async function setUserGroups(userId: number, groupIds: number[]): Promise<PublicUser | undefined> {
    const res = await $fetch<ResultDto<PublicUser>>(`/api/user/${userId}/groups`, {
      method: 'PUT',
      body: { groupIds }
    })
    return assertApiSuccess(res, '更新用户组归属失败')
  }

  async function listRoles(): Promise<RawRole[]> {
    const res = await $fetch<ResultDto<RawRole[]>>('/api/roles')
    return assertApiSuccess(res, '获取角色列表失败') ?? []
  }

  async function getRoleDetail(roleId: number): Promise<RawRole> {
    const res = await $fetch<ResultDto<RawRole>>(`/api/roles/${roleId}`)
    const data = assertApiSuccess(res, '获取角色详情失败')
    if (!data) {
      throw new Error('未找到角色详情')
    }
    return data
  }

  async function createRole(payload: RolePayload): Promise<RawRole | undefined> {
    const res = await $fetch<ResultDto<RawRole>>('/api/roles', {
      method: 'POST',
      body: payload
    })
    return assertApiSuccess(res, '创建角色失败')
  }

  async function updateRole(roleId: number, payload: Partial<RolePayload>): Promise<RawRole | undefined> {
    const res = await $fetch<ResultDto<RawRole>>(`/api/roles/${roleId}`, {
      method: 'PUT',
      body: payload
    })
    return assertApiSuccess(res, '更新角色失败')
  }

  async function deleteRole(roleId: number): Promise<void> {
    const res = await $fetch<ResultDto<boolean>>(`/api/roles/${roleId}`, {
      method: 'DELETE'
    })
    assertApiSuccess(res, '删除角色失败')
  }

  async function setRolePrivileges(roleId: number, privilegeIds: number[]): Promise<RawRole | undefined> {
    const res = await $fetch<ResultDto<RawRole>>(`/api/roles/${roleId}/privileges`, {
      method: 'PUT',
      body: { privilegeIds }
    })
    return assertApiSuccess(res, '更新角色权限失败')
  }

  async function listRoleUsers(roleId: number, params: {
    pageIndex?: number
    pageSize?: number
    keyword?: string
  } = {}): Promise<PageResult<PublicUser>> {
    const res = await $fetch<ResultDto<PageResult<PublicUser>>>(`/api/roles/${roleId}/users`, {
      query: params
    })
    return assertApiSuccess(res, '获取角色成员失败') ?? {
      items: [],
      total: 0,
      pageIndex: params.pageIndex ?? 1,
      pageSize: params.pageSize ?? 10
    }
  }

  async function addRoleUsers(roleId: number, userIds: number[]): Promise<RawRole | undefined> {
    const res = await $fetch<ResultDto<RawRole>>(`/api/roles/${roleId}/users`, {
      method: 'POST',
      body: { userIds }
    })
    return assertApiSuccess(res, '添加角色成员失败')
  }

  async function removeRoleUsers(roleId: number, userIds: number[]): Promise<RawRole | undefined> {
    const res = await $fetch<ResultDto<RawRole>>(`/api/roles/${roleId}/users`, {
      method: 'DELETE',
      body: { userIds }
    })
    return assertApiSuccess(res, '移除角色成员失败')
  }

  async function setRoleGroups(roleId: number, groupIds: number[]): Promise<RawRole | undefined> {
    const res = await $fetch<ResultDto<RawRole>>(`/api/roles/${roleId}/groups`, {
      method: 'PUT',
      body: { groupIds }
    })
    return assertApiSuccess(res, '更新角色用户组绑定失败')
  }

  async function listGroups(): Promise<RawGroup[]> {
    const res = await $fetch<ResultDto<RawGroup[]>>('/api/groups')
    return assertApiSuccess(res, '获取用户组列表失败') ?? []
  }

  async function getGroupDetail(groupId: number): Promise<RawGroup> {
    const res = await $fetch<ResultDto<RawGroup>>(`/api/groups/${groupId}`)
    const data = assertApiSuccess(res, '获取用户组详情失败')
    if (!data) {
      throw new Error('未找到用户组详情')
    }
    return data
  }

  async function createGroup(payload: GroupPayload): Promise<RawGroup | undefined> {
    const res = await $fetch<ResultDto<RawGroup>>('/api/groups', {
      method: 'POST',
      body: payload
    })
    return assertApiSuccess(res, '创建用户组失败')
  }

  async function updateGroup(groupId: number, payload: Partial<GroupPayload>): Promise<RawGroup | undefined> {
    const res = await $fetch<ResultDto<RawGroup>>(`/api/groups/${groupId}`, {
      method: 'PUT',
      body: payload
    })
    return assertApiSuccess(res, '更新用户组失败')
  }

  async function deleteGroup(groupId: number): Promise<void> {
    const res = await $fetch<ResultDto<boolean>>(`/api/groups/${groupId}`, {
      method: 'DELETE'
    })
    assertApiSuccess(res, '删除用户组失败')
  }

  async function setGroupRoles(groupId: number, roleIds: number[]): Promise<RawGroup | undefined> {
    const res = await $fetch<ResultDto<RawGroup>>(`/api/groups/${groupId}/roles`, {
      method: 'PUT',
      body: { roleIds }
    })
    return assertApiSuccess(res, '更新用户组角色绑定失败')
  }

  async function listGroupUsers(groupId: number, params: {
    pageIndex?: number
    pageSize?: number
    keyword?: string
  } = {}): Promise<PageResult<PublicUser>> {
    const res = await $fetch<ResultDto<PageResult<PublicUser>>>(`/api/groups/${groupId}/users`, {
      query: params
    })
    return assertApiSuccess(res, '获取用户组成员失败') ?? {
      items: [],
      total: 0,
      pageIndex: params.pageIndex ?? 1,
      pageSize: params.pageSize ?? 10
    }
  }

  async function addGroupUsers(groupId: number, userIds: number[]): Promise<RawGroup | undefined> {
    const res = await $fetch<ResultDto<RawGroup>>(`/api/groups/${groupId}/users`, {
      method: 'POST',
      body: { userIds }
    })
    return assertApiSuccess(res, '添加用户组成员失败')
  }

  async function removeGroupUsers(groupId: number, userIds: number[]): Promise<RawGroup | undefined> {
    const res = await $fetch<ResultDto<RawGroup>>(`/api/groups/${groupId}/users`, {
      method: 'DELETE',
      body: { userIds }
    })
    return assertApiSuccess(res, '移除用户组成员失败')
  }

  async function listPrivileges(): Promise<RawPrivilege[]> {
    const res = await $fetch<ResultDto<RawPrivilege[]>>('/api/privileges')
    return assertApiSuccess(res, '获取权限列表失败') ?? []
  }

  async function createPrivilege(payload: PrivilegePayload): Promise<RawPrivilege | undefined> {
    const res = await $fetch<ResultDto<RawPrivilege>>('/api/privileges', {
      method: 'POST',
      body: payload
    })
    return assertApiSuccess(res, '创建权限失败')
  }

  async function updatePrivilege(privilegeId: number, payload: PrivilegePayload): Promise<RawPrivilege | undefined> {
    const res = await $fetch<ResultDto<RawPrivilege>>(`/api/privileges/${privilegeId}`, {
      method: 'PUT',
      body: payload
    })
    return assertApiSuccess(res, '更新权限失败')
  }

  async function deletePrivilege(privilegeId: number): Promise<void> {
    const res = await $fetch<ResultDto<boolean>>(`/api/privileges/${privilegeId}`, {
      method: 'DELETE'
    })
    assertApiSuccess(res, '删除权限失败')
  }

  async function setPrivilegeRoles(privilegeId: number, roleIds: number[]): Promise<RawPrivilege | undefined> {
    const res = await $fetch<ResultDto<RawPrivilege>>(`/api/privileges/${privilegeId}/roles`, {
      method: 'PUT',
      body: { roleIds }
    })
    return assertApiSuccess(res, '更新权限引用角色失败')
  }

  return {
    getUsersPage,
    getRbacStats,
    searchUsersByName,
    getUserDetail,
    createUser,
    updateUser,
    activateUser,
    banUser,
    deleteUser,
    setUserRoles,
    setUserGroups,
    listRoles,
    getRoleDetail,
    createRole,
    updateRole,
    deleteRole,
    setRolePrivileges,
    listRoleUsers,
    addRoleUsers,
    removeRoleUsers,
    setRoleGroups,
    listGroups,
    getGroupDetail,
    createGroup,
    updateGroup,
    deleteGroup,
    setGroupRoles,
    listGroupUsers,
    addGroupUsers,
    removeGroupUsers,
    listPrivileges,
    createPrivilege,
    updatePrivilege,
    deletePrivilege,
    setPrivilegeRoles
  }
}
