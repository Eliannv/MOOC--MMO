// Copia los archivos de `archivo_binario` (PostgreSQL) a los buckets S3. Se puede repetir: lo ya copiado se omite.
//   npm run archivos:migrar-s3                     copia y no borra nada
//   npm run archivos:migrar-s3 -- --limpiar-bd     además borra de la base las filas cuyo contenido es idéntico en S3
import { claveArchivo, opcionesArchivo } from '../src/shared/archivos/almacen.js';
import { binarioRepository } from '../src/shared/archivos/binario.repository.js';
import { NOMBRE_FOTO, claveFoto, opcionesFoto } from '../src/shared/archivos/fotos.js';
import { type OpcionesObjeto, type Visibilidad, objetosS3 } from '../src/shared/archivos/objetos-s3.js';
import { NOMBRE_ARCHIVO_INTERNO } from '../src/shared/archivos/recurso-validacion.js';
import { consultar, pool } from '../src/shared/database/pool.js';
import { NOMBRE_RESPALDO_041 } from '../src/shared/database/respaldo-041.js';

if (!objetosS3.activo()) {
  console.error('Configura ALMACEN_OBJETOS=s3 y las variables S3_* en .env.');
  process.exit(1);
}

const limpiarBd = process.argv.includes('--limpiar-bd');
const PREFIJO_FOTO = claveFoto('');

function destino(nombre: string): { visibilidad: Visibilidad; clave: string; opciones: OpcionesObjeto } | null {
  const foto = nombre.startsWith(PREFIJO_FOTO) ? nombre.slice(PREFIJO_FOTO.length) : '';
  if (NOMBRE_FOTO.test(foto)) return { visibilidad: 'publico', clave: claveFoto(foto), opciones: opcionesFoto(foto) };
  if (NOMBRE_ARCHIVO_INTERNO.test(nombre)) {
    return { visibilidad: 'privado', clave: claveArchivo(nombre), opciones: opcionesArchivo(nombre) };
  }
  return null;
}

const total = { subidos: 0, yaEstaban: 0, borradosDeBd: 0, sinReconocer: 0, fallidos: 0 };

async function migrar(nombre: string, tamano: number): Promise<void> {
  const objeto = destino(nombre);
  if (!objeto) {
    total.sinReconocer++;
    return;
  }
  const { visibilidad, clave, opciones } = objeto;
  const copiado = (await objetosS3.existe(visibilidad, clave))?.tamano === tamano;
  if (copiado && !limpiarBd) {
    total.yaEstaban++;
    return;
  }

  const bytes = await binarioRepository.leer(nombre);
  if (!bytes) throw new Error('no se pudo leer de la base');
  if (copiado) {
    total.yaEstaban++;
  } else {
    await objetosS3.guardar(visibilidad, clave, bytes, opciones);
    if ((await objetosS3.existe(visibilidad, clave))?.tamano !== tamano) throw new Error('la copia no coincide en tamaño');
    total.subidos++;
  }

  if (limpiarBd) {
    if (!(await objetosS3.leer(visibilidad, clave))?.equals(bytes)) throw new Error('el contenido en S3 es distinto: la fila se conserva');
    await binarioRepository.eliminar(nombre);
    total.borradosDeBd++;
  }
}

try {
  // El respaldo de la migración 041 es interno de la base: nunca sale de ella.
  const { rows } = await consultar<{ nombre: string; tamano: number }>(
    'SELECT nombre, octet_length(bytes) AS tamano FROM archivo_binario WHERE nombre <> $1 ORDER BY nombre',
    [NOMBRE_RESPALDO_041],
  );
  // De uno en uno: cada archivo pasa entero por la memoria.
  for (const { nombre, tamano } of rows) {
    try {
      await migrar(nombre, tamano);
    } catch (error) {
      total.fallidos++;
      console.error(`✗ ${nombre}: ${(error as Error).message}`);
    }
  }
  console.log(
    `${rows.length} archivos: ${total.subidos} subidos, ${total.yaEstaban} ya estaban, ${total.sinReconocer} con nombre no reconocido, ` +
      `${total.fallidos} con error, ${total.borradosDeBd} borrados de la base.`,
  );
  if (total.fallidos) process.exitCode = 1;
} finally {
  await pool.end();
}
