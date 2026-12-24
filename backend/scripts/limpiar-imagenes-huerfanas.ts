// Busca en el bucket público las imágenes que ya no usa ninguna persona, curso ni lección.
//   npm run archivos:limpiar-huerfanas                  solo informa (equivale a --dry-run)
//   npm run archivos:limpiar-huerfanas -- --ejecutar    las borra
import { claveFoto } from '../src/shared/archivos/fotos.js';
import { objetosS3 } from '../src/shared/archivos/objetos-s3.js';
import { consultar, pool } from '../src/shared/database/pool.js';

if (!objetosS3.activo()) {
  console.error('Configura ALMACEN_OBJETOS=s3 y las variables S3_* en .env.');
  process.exit(1);
}

/** Margen para quien subió una imagen y todavía no ha guardado el curso o la lección. */
const EDAD_MINIMA_MS = 24 * 60 * 60 * 1000;
const ejecutar = process.argv.includes('--ejecutar') && !process.argv.includes('--dry-run');

try {
  // Primero el bucket y después la base: una imagen que se empiece a usar entre medias cuenta como usada.
  const objetos = await objetosS3.listar('publico', claveFoto(''));
  // También cuentan las direcciones completas (dominio propio o CDN) que alguien haya pegado como enlace externo.
  const { rows } = await consultar<{ clave: string }>(
    `SELECT DISTINCT substring(url FROM $1) AS clave
       FROM (SELECT foto_url FROM persona
             UNION ALL SELECT portada_url FROM curso
             UNION ALL SELECT bloque->>'url' FROM leccion CROSS JOIN LATERAL jsonb_array_elements(bloques) AS bloque) AS usadas(url)
      WHERE url ~ $1`,
    ['fotos/[0-9a-f-]{36}\\.(?:jpg|png|webp)'],
  );
  const usadas = new Set(rows.map((r) => r.clave));
  const limite = Date.now() - EDAD_MINIMA_MS;
  const huerfanas = objetos.filter((o) => !usadas.has(o.clave) && o.modificadoEn && o.modificadoEn.getTime() < limite);
  const mb = (huerfanas.reduce((suma, o) => suma + o.tamano, 0) / 1024 / 1024).toFixed(1);
  console.log(`${objetos.length} imágenes en el bucket, ${huerfanas.length} huérfanas con más de 24 h (${mb} MB).`);

  if (ejecutar && huerfanas.length > 0) {
    // Una base sin ninguna imagen en uso casi siempre es la base equivocada: borraría el bucket entero.
    if (usadas.size === 0) throw new Error('La base no usa ninguna imagen: revisa que DB_* apunte a la misma instalación que el bucket.');
    await objetosS3.eliminarLote('publico', huerfanas.map((o) => o.clave));
    console.log(`✓ ${huerfanas.length} imágenes borradas.`);
  } else if (huerfanas.length > 0) {
    console.log('No se borró nada. Para borrarlas: npm run archivos:limpiar-huerfanas -- --ejecutar');
  }
} catch (error) {
  console.error(`✗ ${(error as Error).message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
