/** Полный адрес страницы сайта: origin + base + путь. */
export function siteUrl(path: string): string {
  return `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}${path}`
}
