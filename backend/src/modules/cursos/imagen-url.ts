/** `/img/portada.jpg` o `/img/carpeta/portada.webp`: segmentos sin `..`, espacios, `?` ni `#`. */
const RUTA_IMG = /^\/img(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)+$/;
const RUTA_FOTO_SUBIDA = /^\/api\/fotos\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/;

/**
 * Imagen que se puede mostrar en un curso: una estática del frontend (`/img/…`), una subida (`/api/fotos/<uuid>.<ext>`)
 * o una externa con uno de los `protocolos`, con host y sin credenciales. Nunca `javascript:`, `data:` ni otras rutas propias.
 */
export function esUrlImagen(valor: string, maximo: number, protocolos: readonly string[]): boolean {
  if (!valor || valor.length > maximo) return false;
  if (valor.startsWith('/')) return RUTA_IMG.test(valor) || RUTA_FOTO_SUBIDA.test(valor);

  try {
    const url = new URL(valor);
    return protocolos.includes(url.protocol) && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}
