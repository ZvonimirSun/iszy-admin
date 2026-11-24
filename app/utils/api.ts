import type { ResultDto } from '@zvonimirsun/iszy-common'

interface NormalizedFetchError {
  status?: number
  statusCode?: number
  statusMessage?: string
  message?: string
  data?: {
    message?: string
    statusMessage?: string
  }
  response?: {
    status?: number
  }
}

export function getErrorStatus(error: unknown): number | undefined {
  const normalized = error as NormalizedFetchError | undefined
  return normalized?.statusCode || normalized?.status || normalized?.response?.status
}

export function getApiErrorMessage(error: unknown, fallback = '操作失败，请稍后重试'): string {
  const normalized = error as NormalizedFetchError | undefined
  const status = getErrorStatus(error)

  if (normalized?.data?.message) {
    return normalized.data.message
  }
  if (status === 403) {
    return '当前账号权限不足，后端接口拒绝了本次操作'
  }
  if (status === 401) {
    return '登录状态已失效，请重新登录'
  }
  if (normalized?.message) {
    return normalized.message
  }
  if (normalized?.data?.statusMessage) {
    return normalized.data.statusMessage
  }
  if (normalized?.statusMessage) {
    return normalized.statusMessage
  }
  return fallback
}

export function assertApiSuccess<T>(res: ResultDto<T>, fallback = '操作失败'): T | undefined {
  if (!res.success) {
    throw new Error(res.message || fallback)
  }
  return res.data
}
