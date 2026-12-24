// Comprueba los dos buckets S3 de .env subiendo, leyendo y borrando objetos de prueba. No toca los archivos reales.
//   npm run archivos:probar-s3
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { type Visibilidad, objetosS3 } from '../src/shared/archivos/objetos-s3.js';

if (!objetosS3.activo()) {
  console.error('Configura ALMACEN_OBJETOS=s3 y las variables S3_* en .env.');
  process.exit(1);
}

function exigir(condicion: boolean, mensaje: string): void {
  if (!condicion) throw new Error(mensaje);
}

async function probar(visibilidad: Visibilidad, clave: string, bytes: Buffer, contentType: string): Promise<void> {
  try {
    await objetosS3.guardar(visibilidad, clave, bytes, { contentType, cacheControl: 'no-store' });
    exigir((await objetosS3.existe(visibilidad, clave))?.tamano === bytes.length, 'el objeto subido no existe o cambió de tamaño');
    exigir((await objetosS3.leer(visibilidad, clave))?.equals(bytes) ?? false, 'lo leído no coincide con lo subido');
    exigir((await objetosS3.listar(visibilidad, clave)).length === 1, 'el listado no incluye el objeto subido');

    const url = visibilidad === 'publico' ? objetosS3.urlPublica(clave) : null;
    if (url) {
      const respuesta = await fetch(url, { signal: AbortSignal.timeout(15_000) });
      await respuesta.body?.cancel();
      exigir(respuesta.status === 200, `la URL pública respondió ${respuesta.status}`);
      console.log('✓ publico: accesible por MEDIA_PUBLIC_URL');
    } else if (visibilidad === 'publico') {
      console.log('- publico: MEDIA_PUBLIC_URL sin configurar; las imágenes las servirá la API');
    }

    await objetosS3.eliminarLote(visibilidad, [clave]);
    exigir((await objetosS3.leer(visibilidad, clave)) === null, 'el objeto de prueba no se borró');
  } finally {
    // Aunque algo falle a mitad, no queda el objeto de prueba (borrar dos veces no es un error).
    await objetosS3.eliminar(visibilidad, clave);
  }
  console.log(`✓ ${visibilidad}: subir, comprobar, leer, listar y borrar`);
}

const webp = await sharp({ create: { width: 8, height: 8, channels: 3, background: 'white' } }).webp().toBuffer();
const pruebas = [
  ['privado', `_prueba/${randomUUID()}.txt`, Buffer.from('Prueba de almacenamiento MOOC - MMO'), 'text/plain'],
  ['publico', `fotos/_prueba-${randomUUID()}.webp`, webp, 'image/webp'],
] as const;

for (const [visibilidad, clave, bytes, contentType] of pruebas) {
  try {
    await probar(visibilidad, clave, bytes, contentType);
    const residuos = await objetosS3.listar(visibilidad, visibilidad === 'privado' ? '_prueba/' : 'fotos/_prueba-');
    exigir(residuos.length === 0, `quedan ${residuos.length} objetos de prueba anteriores`);
  } catch (error) {
    console.error(`✗ ${visibilidad}: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}
