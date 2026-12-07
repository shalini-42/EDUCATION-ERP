import axios from 'axios'

/** Prepared for future backend integration. Nothing calls this in Phase 1. */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: 15000,
})
