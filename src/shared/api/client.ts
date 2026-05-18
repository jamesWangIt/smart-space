import axios, { AxiosError } from 'axios'
import type { ApiError } from '../types'

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

export class ApiException extends Error {
  status: number
  errorCode: string

  constructor(payload: ApiError) {
    super(payload.message)
    this.status = payload.status
    this.errorCode = payload.error
    this.name = 'ApiException'
  }
}

apiClient.interceptors.response.use(
  (res) => res,
  (err: AxiosError<{ error?: string; message?: string }>) => {
    const status = err.response?.status ?? 0
    const error = err.response?.data?.error ?? err.code ?? 'NetworkError'
    const message = err.response?.data?.message ?? err.message ?? '请求失败'
    return Promise.reject(new ApiException({ status, error, message }))
  },
)
