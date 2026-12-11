const PAGE_PATHS = Object.freeze({
  dashboard: '/',
  login: '/login',
  requests: '/permintaan',
  users: '/pengguna',
  departments: '/perangkatdaerah',
  profile: '/profil',
})

export function pagePath(page) {
  return PAGE_PATHS[page] || '/'
}

export function resolveRoute(pathname = '/') {
  const path = String(pathname).split(/[?#]/, 1)[0] || '/'
  if (!path.startsWith('/')) return { page: 'notFound' }

  let segments
  try {
    segments = path.split('/').filter(Boolean).map((segment) => decodeURIComponent(segment))
  } catch {
    return { page: 'notFound' }
  }
  if (segments.some((segment) => segment === '.' || segment === '..' || segment.includes('/'))) {
    return { page: 'notFound' }
  }

  if (segments.length === 0 || segments[0] === 'dashboard' && segments.length === 1) return { page: 'dashboard' }
  if (segments.length === 1 && segments[0] === 'login') return { page: 'login' }
  if (segments.length === 1 && segments[0] === 'permintaan') return { page: 'requests' }
  if (segments.length === 2 && segments[0] === 'permintaan' && /^[1-9]\d*$/.test(segments[1])) {
    return { page: 'requests', detailId: segments[1] }
  }
  if (segments.length === 1 && segments[0] === 'pengguna') return { page: 'users' }
  if (segments.length === 1 && segments[0] === 'perangkatdaerah') return { page: 'departments' }
  if (segments.length === 1 && segments[0] === 'profil') return { page: 'profile' }
  return { page: 'notFound' }
}
