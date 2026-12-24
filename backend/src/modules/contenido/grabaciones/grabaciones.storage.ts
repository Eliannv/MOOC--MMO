import { objetosS3 } from '../../../shared/archivos/objetos-s3.js';
import { env } from '../../../shared/config/env.js';
import { AppError } from '../../../shared/http/app-error.js';

const indisponible = () =>
  new AppError(
    503,
    'El almacén de grabaciones no está disponible. Reintenta en un momento.',
    'ALMACEN_NO_DISPONIBLE',
  );
const ruta = (clave: string, numero: number) => `grabaciones/${clave}/${numero}.bin`;

/** Cada grabación recuerda su bucket: las de Supabase se siguen leyendo de allí aunque las nuevas vayan a S3. */
const esS3 = (bucket: string) => bucket === env.S3_BUCKET_PRIVADO;

/** Solo la API conoce la clave del servidor. El alumno recibe bytes autorizados por Learnity. */
async function pedir(ruta: string, opciones: RequestInit = {}) {
  const clave = env.VIDEO_SUPABASE_CLAVE,
    origen = env.VIDEO_SUPABASE_URL;
  if (!clave || !origen) throw indisponible();
  const headers = new Headers(opciones.headers);
  headers.set('apikey', clave);
  headers.set('Cache-Control', 'private, no-store');
  if (!clave.startsWith('sb_secret_')) headers.set('Authorization', 'Bearer ' + clave);
  try {
    const r = await fetch(origen + '/storage/v1/' + ruta, {
      ...opciones,
      headers,
      redirect: 'error',
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) {
      await r.body?.cancel();
      throw indisponible();
    }
    return r;
  } catch {
    throw indisponible();
  }
}

export const storagePrivado = {
  async comprobarBucket(bucket: string) {
    // El API de S3 no dice si un bucket de R2 es público: eso se revisa en el panel de Cloudflare.
    if (esS3(bucket)) return;
    const r = await pedir('bucket/' + encodeURIComponent(bucket));
    const datos = (await r.json().catch(() => null)) as { id: string; public: boolean } | null;
    if (datos?.id !== bucket || datos.public !== false) {
      throw new AppError(
        503,
        'El almacén de grabaciones debe utilizar un bucket privado.',
        'BUCKET_NO_PRIVADO',
      );
    }
  },
  async guardar(bucket: string, clave: string, numero: number, bytes: Buffer) {
    if (esS3(bucket)) {
      await objetosS3.guardar('privado', ruta(clave, numero), bytes, {
        contentType: 'application/octet-stream',
        cacheControl: 'private, no-store',
      });
      return;
    }
    const r = await pedir(`object/${encodeURIComponent(bucket)}/${ruta(clave, numero)}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/octet-stream',
        'cache-control': 'private, no-store',
        'x-upsert': 'true',
      },
      body: new Uint8Array(bytes),
    });
    await r.body?.cancel();
  },
  async leer(bucket: string, clave: string, numero: number, tamano: number) {
    if (esS3(bucket)) {
      const bloque = await objetosS3.leer('privado', ruta(clave, numero));
      if (bloque?.length !== tamano) throw indisponible();
      return bloque;
    }
    const r = await pedir(`object/${encodeURIComponent(bucket)}/${ruta(clave, numero)}`);
    const stream = r.body?.getReader();
    if (!stream) throw indisponible();
    const bytes = Buffer.alloc(tamano);
    let recibidos = 0;
    try {
      while (true) {
        const { done, value } = await stream.read();
        if (done) break;
        if (recibidos + value.length > tamano) {
          await stream.cancel();
          throw indisponible();
        }
        bytes.set(value, recibidos);
        recibidos += value.length;
      }
      if (recibidos !== tamano) throw indisponible();
      return bytes;
    } catch {
      throw indisponible();
    } finally {
      stream.releaseLock();
    }
  },
  async retirar(bucket: string, clave: string, partes: number) {
    const objetos = Array.from({ length: partes }, (_, i) => ruta(clave, i));
    if (esS3(bucket)) {
      await objetosS3.eliminarLote('privado', objetos);
      return;
    }
    const r = await pedir('object/' + encodeURIComponent(bucket), {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ prefixes: objetos }),
    });
    await r.body?.cancel();
  },
};
