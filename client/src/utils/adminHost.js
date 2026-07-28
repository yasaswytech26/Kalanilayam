export const isAdminHost = typeof window !== 'undefined' && window.location.hostname.startsWith('admin.')
export const adminHomePath = isAdminHost ? '/' : '/admin'
export const adminLoginPath = isAdminHost ? '/login' : '/admin/login'
