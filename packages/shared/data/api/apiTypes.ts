/**
 * Shared API type utilities
 */

export interface OffsetPaginationResponse<T> {
  data: T[]
  total: number
  offset: number
  limit: number
}
