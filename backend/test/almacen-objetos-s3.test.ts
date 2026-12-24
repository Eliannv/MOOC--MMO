// Almacén de objetos S3 (ADR-008) sin red ni base de datos: se sustituye el envío del SDK o los métodos de `objetosS3`.
import './ayudas/guardia-bd.js';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, before, beforeEach, describe, it, mock } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DeleteObjectsCommand, PutObjectCommand, S3Client, S3ServiceException } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { carpetaPdfPropia } from './ayudas/archivos.js';
import { iniciarServidor, type Servidor } from './ayudas/servidor.js';

const S3 = {
  ALMACEN_OBJETOS: 's3',
  S3_ENDPOINT: 'https://s3.ejemplo',
  S3_ACCESS_KEY_ID: 'id-de-prueba',
  S3_SECRET_ACCESS_KEY: 'valor-de-prueba-que-no-se-imprime',
  S3_BUCKET_PRIVADO: 'privado-prueba',
  S3_BUCKET_PUBLICO: 'publico-prueba',
};
const CDN = 'https://media.ejemplo';
Object.assign(process.env, S3, { MEDIA_PUBLIC_URL: `${CDN}/` });
const carpeta = carpetaPdfPropia();

// Dinámicos: la configuración se lee al importar, después de fijar las variables de arriba.
const { objetosS3 } = await import('../src/shared/archivos/objetos-s3.js');
const { almacenFotos, PREFIJO_URL_FOTO } = await import('../src/shared/archivos/fotos.js');
const { almacenLocal } = await import('../src/shared/archivos/almacen.js');
const { binarioRepository } = await import('../src/shared/archivos/binario.repository.js');
const { AppError } = await import('../src/shared/http/app-error.js');
const { storagePrivado } = await import('../src/modules/contenido/grabaciones/grabaciones.storage.js');

const conEstado = (estado: number) => (error: unknown) => (error as { status?: number }).status === estado;
const archivosEnDisco = () => readdirSync(carpeta.dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile());

beforeEach(() => { objetosS3.activoEnPruebas = true; });
afterEach(() => {
  objetosS3.activoEnPruebas = false;
  mock.restoreAll();
});
after(() => carpeta.borrar());

/** Sustituye la red por un almacén en memoria con claves `bucket/clave`. */
function almacenEnMemoria() {
  const objetos = new Map<string, Buffer>();
  const guardar = mock.method(objetosS3, 'guardar', async (v: string, clave: string, bytes: Buffer) => { objetos.set(`${v}/${clave}`, bytes); });
  mock.method(objetosS3, 'leer', async (v: string, clave: string) => objetos.get(`${v}/${clave}`) ?? null);
  mock.method(objetosS3, 'existe', async (v: string, clave: string) => {
    const bytes = objetos.get(`${v}/${clave}`);
    return bytes ? { tamano: bytes.length } : null;
  });
  mock.method(objetosS3, 'eliminar', async (v: string, clave: string) => { objetos.delete(`${v}/${clave}`); });
  mock.method(objetosS3, 'eliminarLote', async (v: string, claves: string[]) => { for (const c of claves) objetos.delete(`${v}/${c}`); });
  return { objetos, guardar };
}

describe('Configuración S3', () => {
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const modulo = pathToFileURL(path.join(raiz, 'src', 'shared', 'config', 'env.ts')).href;
  const base = { DB_HOST: 'localhost', DB_NAME: 'x', DB_USER: 'x', DB_PASSWORD: 'x', JWT_SECRET: 'x'.repeat(32) };

  /** Carga env.ts en un proceso aparte y sin .env: devuelve MEDIA_PUBLIC_URL o las variables rechazadas. */
  function arrancar(extra: Record<string, string>): Promise<{ codigo: number; salida: string }> {
    const vacia = mkdtempSync(path.join(os.tmpdir(), 'mooc-env-'));
    return new Promise((resolver) => {
      execFile(
        process.execPath,
        ['--import', import.meta.resolve('tsx'), '-e', `import(${JSON.stringify(modulo)}).then(({ env }) => console.log(env.MEDIA_PUBLIC_URL ?? 'sin CDN'))`],
        { cwd: vacia, env: { PATH: process.env['PATH'] ?? '', ...base, ...extra } },
        (error, stdout, stderr) => {
          rmSync(vacia, { recursive: true, force: true });
          resolver({ codigo: error ? 1 : 0, salida: stdout + stderr });
        },
      );
    });
  }

  it('acepta local sin variables S3 y s3 completo; quita la barra final de MEDIA_PUBLIC_URL', async () => {
    const [local, s3, conCdn] = await Promise.all([arrancar({}), arrancar(S3), arrancar({ ...S3, MEDIA_PUBLIC_URL: `${CDN}/` })]);
    assert.deepEqual([local.codigo, s3.codigo, conCdn.codigo], [0, 0, 0], local.salida + s3.salida + conCdn.salida);
    assert.equal(conCdn.salida.trim(), CDN);
  });

  it('no arranca con S3 incompleto, sin HTTPS o con el mismo bucket para lo público y lo privado', async () => {
    const { S3_SECRET_ACCESS_KEY: _omitida, ...sinSecreto } = S3;
    const { ALMACEN_OBJETOS: _local, S3_BUCKET_PUBLICO: _publico, ...soloVideo } = S3;
    const casos: [Record<string, string>, string][] = [
      [sinSecreto, 'S3_SECRET_ACCESS_KEY'],
      [{ ...soloVideo, VIDEO_ALMACEN: 's3' }, 'S3_BUCKET_PUBLICO'],
      [{ ...S3, S3_ENDPOINT: 'http://s3.ejemplo' }, 'S3_ENDPOINT'],
      [{ ...S3, S3_ENDPOINT: 'https://s3.ejemplo/privado-prueba' }, 'S3_ENDPOINT'],
      [{ ...S3, S3_BUCKET_PUBLICO: S3.S3_BUCKET_PRIVADO }, 'S3_BUCKET_PRIVADO'],
      [{ MEDIA_PUBLIC_URL: `${CDN}/fotos` }, 'MEDIA_PUBLIC_URL'],
    ];
    await Promise.all(casos.map(async ([extra, variable]) => {
      const { codigo, salida } = await arrancar(extra);
      assert.equal(codigo, 1, variable);
      assert.match(salida, new RegExp(`"variable":"${variable}"`));
      assert.ok(!salida.includes(S3.S3_SECRET_ACCESS_KEY), 'nunca imprime el secreto');
    }));
  });
});

describe('Puerto objetosS3', () => {
  const fallo = (name: string, estado: number) =>
    new S3ServiceException({ name, $fault: 'client', $metadata: { httpStatusCode: estado }, message: name });
  /** `send` tiene muchas sobrecargas: el doble recibe solo la orden. */
  const alEnviar = (respuesta: (orden: unknown) => unknown) =>
    mock.method(S3Client.prototype, 'send', (async (orden: unknown) => respuesta(orden)) as unknown as S3Client['send']);

  it('en pruebas está apagado salvo que se active, y la URL pública solo existe con él activo', () => {
    assert.equal(objetosS3.urlPublica('fotos/a.webp'), `${CDN}/fotos/a.webp`);
    objetosS3.activoEnPruebas = false;
    assert.equal(objetosS3.activo(), false);
    assert.equal(objetosS3.urlPublica('fotos/a.webp'), null);
  });

  it('sube al bucket que corresponde con su tipo y su caché', async () => {
    const enviar = alEnviar(() => ({}));
    await objetosS3.guardar('privado', 'archivos/a.pdf', Buffer.from('x'), { contentType: 'application/pdf', cacheControl: 'private, no-store' });
    const orden = enviar.mock.calls[0]!.arguments[0] as unknown;
    assert.ok(orden instanceof PutObjectCommand);
    assert.deepEqual(orden.input, {
      Bucket: S3.S3_BUCKET_PRIVADO, Key: 'archivos/a.pdf', Body: Buffer.from('x'), ContentType: 'application/pdf', CacheControl: 'private, no-store',
    });
  });

  it('un objeto que no existe es null; un bucket inexistente, un permiso denegado o la red caída son 503', async () => {
    for (const error of [fallo('NoSuchKey', 404), fallo('NotFound', 404)]) {
      alEnviar(() => { throw error; });
      assert.equal(await objetosS3.leer('privado', 'a'), null);
      assert.equal(await objetosS3.existe('privado', 'a'), null);
      mock.restoreAll();
    }
    for (const error of [fallo('NoSuchBucket', 404), fallo('AccessDenied', 403), new Error('ECONNREFUSED')]) {
      alEnviar(() => { throw error; });
      await assert.rejects(objetosS3.leer('privado', 'a'), conEstado(503), error.message);
      await assert.rejects(objetosS3.guardar('privado', 'a', Buffer.from('x')), conEstado(503), error.message);
      mock.restoreAll();
    }
  });

  it('borra en lotes de 1000 y no da por buena una respuesta con errores parciales', async () => {
    const enviar = alEnviar(() => ({}));
    await objetosS3.eliminarLote('publico', Array.from({ length: 2001 }, (_, i) => `fotos/${i}`));
    const lotes = enviar.mock.calls.map(({ arguments: [orden] }) => {
      const recibida = orden as unknown;
      assert.ok(recibida instanceof DeleteObjectsCommand);
      return recibida.input.Delete?.Objects?.length;
    });
    assert.deepEqual(lotes, [1000, 1000, 1]);
    mock.restoreAll();
    alEnviar(() => ({ Errors: [{ Key: 'fotos/0', Code: 'InternalError' }] }));
    await assert.rejects(objetosS3.eliminarLote('publico', ['fotos/0']), conEstado(503));
  });

  it('el listado recorre todas las páginas', async () => {
    const fecha = new Date();
    alEnviar((orden) => (orden as { input: { ContinuationToken?: string } }).input.ContinuationToken
      ? { Contents: [{ Key: 'fotos/b', Size: 2 }] }
      : { Contents: [{ Key: 'fotos/a', Size: 1, LastModified: fecha }], IsTruncated: true, NextContinuationToken: 'siguiente' });
    assert.deepEqual(await objetosS3.listar('publico', 'fotos/'), [
      { clave: 'fotos/a', tamano: 1, modificadoEn: fecha }, { clave: 'fotos/b', tamano: 2, modificadoEn: null },
    ]);
  });
});

describe('Fotos: WebP sin metadatos y bucket público', () => {
  /** Foto de teléfono: apaisada en el sensor, girada por EXIF y con la ubicación GPS. */
  const fotoDeTelefono = () =>
    sharp({ create: { width: 2400, height: 1200, channels: 3, background: 'purple' } })
      .withExif({ IFD0: { Make: 'Telefono' }, IFD3: { GPSLatitudeRef: 'S', GPSLatitude: '3/1 15/1 0/1' } })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();

  it('gira, reduce a 1600 px, convierte a WebP y elimina EXIF y GPS; no escribe en disco ni en la base', async () => {
    const original = await fotoDeTelefono();
    assert.ok((await sharp(original).metadata()).exif?.includes('Telefono'), 'la foto de partida sí lleva EXIF');
    const { objetos, guardar } = almacenEnMemoria();
    const enBase = mock.method(binarioRepository, 'guardar', async () => undefined);

    const url = await almacenFotos.guardar(original);
    assert.match(url, /^\/api\/fotos\/[0-9a-f-]{36}\.webp$/, 'en la base se guarda la ruta propia, no la del proveedor');
    const nombre = url.slice(PREFIJO_URL_FOTO.length);
    assert.deepEqual(guardar.mock.calls[0]!.arguments[3], { contentType: 'image/webp', cacheControl: 'public, max-age=31536000, immutable' });

    const { format, width, height, exif, orientation } = await sharp(objetos.get(`publico/fotos/${nombre}`)).metadata();
    assert.deepEqual({ format, width, height, exif, orientation }, { format: 'webp', width: 800, height: 1600, exif: undefined, orientation: undefined });
    assert.equal(enBase.mock.callCount(), 0);
    assert.equal(archivosEnDisco().length, 0);

    assert.equal((await almacenFotos.leer(nombre)).tipo, 'image/webp');
    await almacenFotos.eliminarPorUrl(url);
    assert.equal(objetos.size, 0);
    await assert.rejects(almacenFotos.leer(nombre), conEstado(404));
  });

  it('no amplía las imágenes pequeñas y rechaza las dañadas', async () => {
    const { objetos } = almacenEnMemoria();
    const pequena = await sharp({ create: { width: 40, height: 20, channels: 4, background: 'transparent' } }).png().toBuffer();
    await almacenFotos.guardar(pequena);
    const { width, hasAlpha } = await sharp([...objetos.values()][0]).metadata();
    assert.deepEqual({ width, hasAlpha }, { width: 40, hasAlpha: true });
    const cortada = (await fotoDeTelefono()).subarray(0, 900);
    await assert.rejects(almacenFotos.guardar(cortada), conEstado(400));
  });

  it('una foto anterior a S3 se lee de archivo_binario; si S3 falla no se confunde con que no exista', async () => {
    almacenEnMemoria();
    const nombre = `${randomUUID()}.jpg`;
    mock.method(binarioRepository, 'leer', async (clave: string) => (clave === `fotos/${nombre}` ? Buffer.from('legado') : null));
    assert.deepEqual(await almacenFotos.leer(nombre), { bytes: Buffer.from('legado'), tipo: 'image/jpeg' });
    mock.method(objetosS3, 'leer', () => Promise.reject(new AppError(503, 'sin red')));
    await assert.rejects(almacenFotos.leer(nombre), conEstado(503));
  });
});

describe('GET /api/fotos/:nombre con CDN', () => {
  let srv: Servidor;
  before(async () => { srv = await iniciarServidor(); });
  after(() => srv.cerrar());

  it('redirige a la CDN si la foto está en S3, sirve los bytes si es anterior y da 404 a nombres inválidos', async () => {
    const { objetos } = almacenEnMemoria();
    const [nueva, legada] = [`${randomUUID()}.webp`, `${randomUUID()}.png`];
    objetos.set(`publico/fotos/${nueva}`, Buffer.from('x'));
    mock.method(binarioRepository, 'leer', async (clave: string) => (clave === `fotos/${legada}` ? Buffer.from('legado') : null));

    const redirigida = await srv.pedir(`/api/fotos/${nueva}`);
    assert.equal(redirigida.status, 302);
    assert.equal(redirigida.headers.get('location'), `${CDN}/fotos/${nueva}`);
    assert.equal(redirigida.headers.get('cache-control'), 'public, max-age=3600');

    const directa = await srv.pedir(`/api/fotos/${legada}`);
    assert.deepEqual([directa.status, directa.headers.get('content-type'), directa.texto], [200, 'image/png', 'legado']);

    for (const nombre of [`${randomUUID()}.webp`, 'abc.png', '..%2Fsecreto.png']) {
      assert.equal((await srv.pedir(`/api/fotos/${nombre}`)).status, 404, nombre);
    }
  });
});

describe('Archivos privados y grabaciones en el bucket privado', () => {
  it('guarda desde bytes o desde el temporal, que se descarta, y borra', async () => {
    const { objetos, guardar } = almacenEnMemoria();
    const enBase = mock.method(binarioRepository, 'guardar', async () => undefined);
    const [pdf, zip] = [`${randomUUID()}.pdf`, `${randomUUID()}.zip`];
    await almacenLocal.guardar(pdf, Buffer.from('pdf'));
    const temporal = await almacenLocal.reservarTemporal();
    writeFileSync(temporal, 'zip');
    await almacenLocal.guardar(zip, { rutaTemporal: temporal });

    assert.deepEqual([...objetos.keys()], [`privado/archivos/${pdf}`, `privado/archivos/${zip}`]);
    assert.deepEqual(guardar.mock.calls.map((c) => c.arguments[3]), [
      { contentType: 'application/pdf', cacheControl: 'private, no-store' }, { contentType: 'application/zip', cacheControl: 'private, no-store' },
    ]);
    assert.equal(enBase.mock.callCount(), 0);
    assert.equal(archivosEnDisco().length, 0, 'no queda ni el temporal');

    assert.deepEqual(await almacenLocal.leer(zip, 3), Buffer.from('zip'));
    await assert.rejects(almacenLocal.leer(zip, 4), conEstado(404), 'el tamaño debe coincidir');
    await almacenLocal.eliminar(pdf);
    await almacenLocal.eliminar(pdf);
    assert.deepEqual([...objetos.keys()], [`privado/archivos/${zip}`]);
  });

  it('un archivo anterior a S3 se lee de archivo_binario, y nunca se acepta un nombre o temporal ajeno', async () => {
    const { objetos } = almacenEnMemoria();
    const nombre = `${randomUUID()}.pdf`;
    mock.method(binarioRepository, 'leer', async (clave: string) => (clave === nombre ? Buffer.from('legado') : null));
    assert.deepEqual(await almacenLocal.leer(nombre, 6), Buffer.from('legado'));
    await assert.rejects(almacenLocal.leer('../secreto.pdf', 6), conEstado(404));
    await assert.rejects(almacenLocal.guardar(nombre, { rutaTemporal: path.join(carpeta.dir, 'fuera.tmp') }), conEstado(500));
    assert.equal(objetos.size, 0);
  });

  it('las grabaciones usan el bucket privado y las de otro bucket siguen en Supabase', async () => {
    const { objetos } = almacenEnMemoria();
    const [bucket, clave] = [S3.S3_BUCKET_PRIVADO, randomUUID()];
    await storagePrivado.comprobarBucket(bucket);
    await storagePrivado.guardar(bucket, clave, 0, Buffer.from('bloque'));
    assert.deepEqual([...objetos.keys()], [`privado/grabaciones/${clave}/0.bin`]);
    assert.deepEqual(await storagePrivado.leer(bucket, clave, 0, 6), Buffer.from('bloque'));
    await assert.rejects(storagePrivado.leer(bucket, clave, 0, 5), conEstado(503));
    await storagePrivado.retirar(bucket, clave, 1);
    assert.equal(objetos.size, 0);
    // Sin VIDEO_SUPABASE_* configurado, el adaptador de Supabase responde 503: la petición no fue a S3.
    await assert.rejects(storagePrivado.guardar('learnity-videos', clave, 0, Buffer.from('x')), conEstado(503));
    assert.equal(objetos.size, 0);
  });
});
