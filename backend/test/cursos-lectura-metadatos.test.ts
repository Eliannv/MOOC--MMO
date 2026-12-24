// Bloque 3 (ADR-007, migración 047): metadatos virtuales del curso, lecciones LECTURA por bloques e íconos MMO.
import './ayudas/guardia-bd.js';
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { carpetaPdfPropia, pdfMinimo, subirPdf } from './ayudas/archivos.js';
import { crearFixtures, type Fixtures } from './ayudas/bd-fixtures.js';
import { fabricaCursos } from './ayudas/cursos-http.js';
import { crearMarca } from './ayudas/datos.js';
import { iniciarServidor, type Respuesta, type Servidor } from './ayudas/servidor.js';
import { fabricaCuentas, limpiarMarca, type Cuenta } from './ayudas/sesiones.js';
import type { MetadatosVirtuales } from '../src/modules/cursos/index.js';

const marca = crearMarca('lectura');
const almacen = carpetaPdfPropia();
let f: Fixtures;
let srv: Servidor;
let c: ReturnType<typeof fabricaCursos>;
let docente: Cuenta;
let admin: Cuenta;
let alumna: Cuenta;
let categoria = 0;
const imagenes: string[] = [];

const como = (u: Cuenta, metodo: string, ruta: string, cuerpo?: unknown) => c.como(u, metodo, ruta, cuerpo);
function ok(r: Respuesta, esperado = 200) {
  assert.equal(r.status, esperado, r.texto.slice(0, 600));
  return r.json;
}
/** 400 con un detalle cuyo campo empieza por `campo`. */
function rechaza(r: Respuesta, campo: string) {
  assert.equal(r.status, 400, r.texto.slice(0, 600));
  assert.ok(r.json.error.detalles.some((d: { campo: string }) => d.campo.startsWith(campo)), r.texto);
}

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
function subirImagen(bytes: Buffer, quien: Cuenta | null = docente) {
  const fd = new FormData();
  fd.append('foto', new Blob([new Uint8Array(bytes)]), 'infografia.png');
  return srv.pedir('/api/cursos/imagen-lectura', { metodo: 'POST', token: quien?.token, crudo: fd });
}

const TEXTO = { tipo: 'texto', titulo: 'Qué es', cuerpo: 'Si a < b, <3 y 5 > 4: texto normal.\n- Viñeta' };
const DESTACADO = { tipo: 'destacado', estilo: 'practica', cuerpo: 'Recuerda respirar.' };
const imagen = (url: string) => ({ tipo: 'imagen', url, alt: 'Mapa conceptual', pie: 'Figura 1', explicacion: 'Se lee de arriba abajo.' });
const lectura = (extra: object = {}, orden = 1) => ({ titulo: 'Lectura guiada', orden, tipo: 'LECTURA', ...extra });

async function cursoConModulo() {
  const idCurso = await c.crearCurso(docente);
  return { idCurso, idModulo: await c.crearModulo(docente, idCurso) };
}
const crearLectura = (idModulo: number, extra: object = {}) => como(docente, 'POST', `/api/modulos/${idModulo}/lecciones`, lectura(extra));

before(async () => {
  f = await crearFixtures();
  srv = await iniciarServidor();
  const cuentas = fabricaCuentas(f, srv, marca);
  docente = await cuentas.crearCuenta(['ESTUDIANTE', 'DOCENTE']);
  admin = await cuentas.crearCuenta(['ESTUDIANTE', 'ADMIN']);
  alumna = await cuentas.crearCuenta(['ESTUDIANTE']);
  const { rows } = await f.query<{ id: number }>(
    'INSERT INTO categoria (nombre, creada_por) VALUES ($1, $2) RETURNING id_categoria AS id', [marca, admin.idPersona]);
  categoria = rows[0]!.id;
  c = fabricaCursos(srv, marca, () => categoria);
});

after(async () => {
  await srv?.cerrar();
  if (f) {
    // Las imágenes no pertenecen a ninguna cuenta: se borran aquí para no dejarlas en archivo_binario.
    const { almacenFotos } = await import('../src/shared/archivos/fotos.js');
    for (const url of imagenes) await almacenFotos.eliminarPorUrl(url);
    await limpiarMarca(f, marca);
    await f.cerrar();
  }
  almacen.borrar();
});

describe('Metadatos virtuales del curso', () => {
  const VACIOS = { enfoques: [], publicoObjetivo: null, duracionEstimadaMin: null, programa: null };
  const metadatos = ({ enfoques, publicoObjetivo, duracionEstimadaMin, programa }: MetadatosVirtuales) =>
    ({ enfoques, publicoObjetivo, duracionEstimadaMin, programa });

  it('son opcionales, se normalizan y omitirlos al editar conserva los guardados', async () => {
    const creado = ok(await como(docente, 'POST', '/api/cursos', c.datosCurso('sin metadatos')), 201);
    assert.deepEqual(metadatos(creado), VACIOS);

    const ruta = `/api/cursos/${creado.id}`;
    const completo = ok(await como(docente, 'PUT', ruta, c.datosCurso('con metadatos', {
      enfoques: [' Derechos ', 'Género', 'género'], publicoObjetivo: ' Emprendedoras ', duracionEstimadaMin: 90, programa: '   ',
    })));
    const esperado = { enfoques: ['Derechos', 'Género'], publicoObjetivo: 'Emprendedoras', duracionEstimadaMin: 90, programa: null };
    assert.deepEqual(metadatos(completo), esperado);
    assert.deepEqual(metadatos(ok(await como(docente, 'GET', `/api/docente/cursos/${creado.id}`))), esperado);

    // El editor actual no los envía todavía: guardar la ficha no puede borrarlos.
    assert.deepEqual(metadatos(ok(await como(docente, 'PUT', ruta, c.datosCurso('omitidos')))), esperado);
    assert.deepEqual(metadatos(ok(await como(docente, 'PUT', ruta, c.datosCurso('borrados', VACIOS)))), VACIOS);
  });

  it('rechaza valores fuera de rango y campos presenciales', async () => {
    const crear = (extra: object) => como(docente, 'POST', '/api/cursos', c.datosCurso('inválido', extra as Record<string, unknown>));
    rechaza(await crear({ enfoques: Array.from({ length: 9 }, (_, i) => `Enfoque ${i}`) }), 'enfoques');
    rechaza(await crear({ enfoques: ['x'] }), 'enfoques');
    rechaza(await crear({ publicoObjetivo: 'a'.repeat(201) }), 'publicoObjetivo');
    rechaza(await crear({ programa: 'a'.repeat(121) }), 'programa');
    for (const mala of [0, 6001, 1.5, '90']) rechaza(await crear({ duracionEstimadaMin: mala }), 'duracionEstimadaMin');
    assert.equal((await crear({ lugar: 'Machala' })).status, 400);
  });
});

describe('Lecciones LECTURA', () => {
  it('guarda los tres bloques en orden; omitirlos conserva y [] los vacía', async () => {
    const { idModulo } = await cursoConModulo();
    const subida = ok(await subirImagen(PNG), 201);
    imagenes.push(subida.imagenUrl);
    assert.match(subida.imagenUrl, /^\/api\/fotos\/[0-9a-f-]{36}\.webp$/);
    assert.equal((await srv.pedir(subida.imagenUrl)).headers.get('content-type'), 'image/webp');

    const bloques = [TEXTO, imagen(subida.imagenUrl), DESTACADO, imagen('https://mmoecuador.org/mapa.webp'), imagen('/img/mapa.png')];
    const creada = ok(await crearLectura(idModulo, { bloques }), 201).modulos[0].lecciones[0];
    assert.equal(creada.tipo, 'LECTURA');
    assert.deepEqual(creada.bloques, bloques);

    const ruta = `/api/lecciones/${creada.id}`;
    const editar = async (extra: object) => ok(await como(docente, 'PUT', ruta, lectura(extra))).modulos[0].lecciones[0].bloques;
    assert.deepEqual(await editar({ titulo: 'Solo cambia el título' }), bloques);
    // Los opcionales vacíos no se guardan.
    assert.deepEqual(await editar({ bloques: [{ ...DESTACADO, titulo: '  ' }] }), [DESTACADO]);
    assert.deepEqual(await editar({ bloques: [] }), []);
    // El tipo no cambia y los demás tipos no admiten bloques.
    assert.equal((await como(docente, 'PUT', ruta, { titulo: 'L', orden: 1, tipo: 'DOCUMENTO' })).status, 400);
    assert.equal((await como(docente, 'PUT', ruta, { titulo: 'L', orden: 1, tipo: 'DOCUMENTO', bloques: [] })).status, 400);
  });

  it('rechaza HTML, direcciones peligrosas, tipos y campos desconocidos y listas de más de 30', async () => {
    const { idModulo } = await cursoConModulo();
    const malos: [string, unknown][] = [
      ['script', { ...TEXTO, cuerpo: 'Hola <script>alert(1)</script>' }],
      ['etiqueta en el título', { ...TEXTO, titulo: '<b>Qué es</b>' }],
      ['atributo de evento', { ...DESTACADO, cuerpo: '<img src=x onerror=alert(1)>' }],
      ['comentario HTML', { ...TEXTO, cuerpo: 'a <!-- b' }],
      ['HTML en la explicación', { ...imagen('/img/a.png'), explicacion: '<iframe src="//x"></iframe>' }],
      ['NUL', { ...TEXTO, cuerpo: 'a\u0000b' }],
      ['sustituto suelto', { ...TEXTO, cuerpo: 'a\ud800b' }],
      ['cuerpo vacío', { ...TEXTO, cuerpo: '   ' }],
      ['cuerpo largo', { ...TEXTO, cuerpo: 'a'.repeat(4001) }],
      ['sin alt', { tipo: 'imagen', url: '/img/a.png' }],
      ['estilo desconocido', { ...DESTACADO, estilo: 'rojo' }],
      ['tipo desconocido', { tipo: 'html', cuerpo: 'x' }],
      ['campo de más', { ...TEXTO, html: 'x' }],
      ...['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:image/svg+xml;base64,PHN2Zz4=', 'http://ejemplo.com/a.png', '//evil.com/a.png',
        '/api/admin/usuarios', '/api/fotos/../../secreto.png', '/img/../api/salud', 'https://u:p@ejemplo.com/a.png',
        `https://ejemplo.com/${'a'.repeat(490)}.png`].map((url): [string, unknown] => [url, imagen(url)]),
    ];
    for (const [nombre, bloque] of malos) {
      const r = await crearLectura(idModulo, { bloques: [bloque] });
      assert.equal(r.status, 400, `${nombre}: ${r.texto.slice(0, 200)}`);
      assert.ok(r.json.error.detalles.some((d: { campo: string }) => d.campo.startsWith('bloques.0')), nombre);
    }
    rechaza(await crearLectura(idModulo, { bloques: Array.from({ length: 31 }, () => TEXTO) }), 'bloques');
    ok(await crearLectura(idModulo, { bloques: Array.from({ length: 30 }, () => TEXTO) }), 201);
  });

  it('la subida exige un docente y una imagen real, de hasta 2 MB y 40 megapíxeles', async () => {
    assert.equal((await subirImagen(PNG, null)).status, 401);
    assert.equal((await subirImagen(PNG, alumna)).status, 403);
    assert.equal((await subirImagen(Buffer.from('<svg onload=alert(1)>'))).status, 415);
    assert.equal((await subirImagen(Buffer.from('MZ no es una imagen'))).status, 415);
    assert.equal((await subirImagen(Buffer.alloc(2 * 1024 * 1024 + 1, 0xff))).status, 413);
    const bomba = Buffer.from(PNG);
    bomba.writeUInt32BE(30_000, 16);
    bomba.writeUInt32BE(30_000, 20);
    rechaza(await subirImagen(bomba), 'foto');
  });

  it('vacía bloquea el envío a revisión; con un bloque se aprueba y la alumna la lee y la completa', async () => {
    const { idCurso, idModulo } = await cursoConModulo();
    const vacia = ok(await crearLectura(idModulo), 201);
    const id = vacia.modulos[0].lecciones[0].id as number;
    assert.deepEqual(vacia.modulos[0].lecciones[0].bloques, []);
    const envio = await como(docente, 'POST', `/api/cursos/${idCurso}/enviar-revision`);
    rechaza(envio, 'modulos.0.lecciones.0.bloques');
    assert.match(envio.texto, /Añade al menos un bloque de contenido a Lectura guiada\./);

    const bloques = [TEXTO, DESTACADO];
    ok(await como(docente, 'PUT', `/api/lecciones/${id}`, lectura({ bloques })));
    ok(await como(docente, 'PUT', `/api/cursos/${idCurso}`, c.datosCurso('publicado', { enfoques: ['Derechos'], programa: 'CAI' })));
    const conPdf = ok(await subirPdf(srv, id, docente.token, await pdfMinimo()));
    const idPdf = conPdf.modulos[0].lecciones[0].archivo.id as number;
    await c.enviarARevision(docente, idCurso);

    const revision = ok(await como(admin, 'GET', `/api/admin/cursos/${idCurso}`));
    assert.deepEqual(revision.enfoques, ['Derechos']);
    assert.equal(revision.programa, 'CAI');
    assert.deepEqual(revision.modulos[0].lecciones[0].bloques, bloques);
    ok(await como(admin, 'PUT', `/api/admin/cursos/${idCurso}/revision`, { decision: 'APROBAR' }));

    // Ficha pública: metadatos y tipo, nunca el contenido de la lectura.
    const publico = await srv.pedir(`/api/cursos/${idCurso}`);
    const ficha = ok(publico);
    assert.deepEqual([ficha.enfoques, ficha.publicoObjetivo, ficha.duracionEstimadaMin, ficha.programa], [['Derechos'], null, null, 'CAI']);
    assert.equal(ficha.temario[0].lecciones[0].tipo, 'LECTURA');
    assert.ok(!publico.texto.includes(DESTACADO.cuerpo));

    const aula = `/api/mi-aprendizaje/cursos/${idCurso}`;
    assert.equal((await como(alumna, 'GET', aula)).status, 404, 'sin inscripción no hay contenido');
    ok(await como(alumna, 'POST', `/api/cursos/${idCurso}/inscripcion`), 201);
    const leccion = ok(await como(alumna, 'GET', aula)).modulos[0].lecciones[0];
    assert.deepEqual(leccion.bloques, bloques);
    assert.equal(leccion.archivoId, idPdf);
    assert.equal((await como(alumna, 'GET', `/api/archivos/${idPdf}`)).status, 200, 'material de apoyo');

    const progreso = (completada: boolean) => como(alumna, 'PUT', `/api/lecciones/${id}/progreso`, { completada });
    assert.equal(ok(await progreso(true)).estado, 'COMPLETADA');
    assert.equal(ok(await progreso(false)).progresoPct, 0);

    // Publicado: no puede quedarse sin ningún contenido disponible.
    assert.equal((await como(docente, 'PUT', `/api/lecciones/${id}`, lectura({ bloques: [] }))).status, 400);
    assert.deepEqual(ok(await como(alumna, 'GET', aula)).modulos[0].lecciones[0].bloques, bloques);
  });
});

describe('Íconos de categoría del MMO', () => {
  it('acepta award, shield-check, users y lock', async () => {
    for (const icono of ['award', 'shield-check', 'users', 'lock']) {
      const r = ok(await como(admin, 'POST', '/api/admin/categorias', { nombre: `${marca} ${icono}`, icono }), 201);
      assert.equal(r.icono, icono);
    }
  });
});
