import { z } from 'zod';
import { textoSeguro } from '../../../shared/http/esquemas.js';
import { esUrlImagen } from '../imagen-url.js';

export const datosModuloSchema = z.strictObject({
  titulo: z.string().trim().min(1).max(150),
  orden: z.number().int().min(1).max(10),
});

export type DatosModulo = z.infer<typeof datosModuloSchema>;

const datosDocumentoSchema = z.strictObject({
  titulo: z.string().trim().min(1).max(150),
  orden: z.number().int().min(1).max(12),
  tipo: z.literal('DOCUMENTO'),
});

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** Acepta solo IDs y enlaces del proveedor conocido; nunca un iframe arbitrario. */
export function extraerYoutubeVideoId(entrada: string): string | null {
  if (VIDEO_ID.test(entrada)) return entrada;
  let url: URL;
  try { url = new URL(entrada); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) return null;
  const host = url.hostname.toLowerCase();
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const match = /^\/([A-Za-z0-9_-]{11})\/?$/.exec(url.pathname);
    return match?.[1] ?? null;
  }
  if (!['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)) return null;
  if (url.pathname === '/watch') {
    const ids = url.searchParams.getAll('v');
    return ids.length === 1 && VIDEO_ID.test(ids[0]!) ? ids[0]! : null;
  }
  const match = /^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})\/?$/.exec(url.pathname);
  return match?.[1] ?? null;
}

const datosVideoSchema = z.strictObject({
  titulo: z.string().trim().min(1).max(150),
  orden: z.number().int().min(1).max(12),
  tipo: z.literal('VIDEO'),
  grupoId: z.number().int().positive().nullable().optional(),
  grabacionId: z.uuid().optional(),
  youtubeUrl: z.string().trim().min(1).max(255).refine(
    (valor) => extraerYoutubeVideoId(valor) !== null,
    'Indica un enlace válido de YouTube o su ID.',
  ).optional(),
}).refine((v) => Boolean(v.youtubeUrl) !== Boolean(v.grabacionId), {
  message: 'Elige una grabación o un enlace de YouTube.', path: ['youtubeUrl'],
});

/** Las preguntas se guardan aparte, con `PUT /lecciones/:id/evaluacion`. */
const datosEvaluacionSchema = z.strictObject({
  titulo: z.string().trim().min(1).max(150),
  orden: z.number().int().min(1).max(12),
  tipo: z.literal('EVALUACION'),
});

export const MAX_BLOQUES = 30;

/** Etiqueta o comentario HTML; `a < b` y `<3` son texto normal. */
const HTML = /<\/?[a-z][^<>]*>|<!--/i;

/** Texto plano: la aplicación lo pinta como texto, nunca como HTML. Sin sustitutos sueltos, que `jsonb` no admite. */
const textoPlano = (maximo: number) => textoSeguro().trim().max(maximo)
  .refine((valor) => !HTML.test(valor), 'Escribe solo texto: no se admite HTML.')
  .refine((valor) => !/\p{Cs}/u.test(valor), 'Contiene caracteres no válidos.');
const textoObligatorio = (maximo: number) => textoPlano(maximo).min(1);
/** Vacío equivale a no enviarlo. */
const textoOpcional = (maximo: number) => textoPlano(maximo).transform((valor) => valor || undefined).optional();

/** Contenido de una LECTURA (ADR-007): tres bloques tipados, sin HTML libre. */
export const bloqueLecturaSchema = z.discriminatedUnion('tipo', [
  z.strictObject({
    tipo: z.literal('texto'),
    titulo: textoOpcional(160),
    cuerpo: textoObligatorio(4000),
  }),
  z.strictObject({
    tipo: z.literal('imagen'),
    url: z.string().trim().refine(
      (valor) => esUrlImagen(valor, 500, ['https:']),
      'Sube la imagen o indica un enlace https:// de hasta 500 caracteres.',
    ),
    alt: textoObligatorio(200),
    pie: textoOpcional(200),
    explicacion: textoOpcional(2000),
  }),
  z.strictObject({
    tipo: z.literal('destacado'),
    estilo: z.enum(['neutro', 'practica']),
    titulo: textoOpcional(140),
    cuerpo: textoObligatorio(1500),
  }),
]);

export type BloqueLectura = z.infer<typeof bloqueLecturaSchema>;

/** Puede guardarse sin bloques mientras se prepara; para enviar el curso a revisión necesita al menos uno. */
const datosLecturaSchema = z.strictObject({
  titulo: z.string().trim().min(1).max(150),
  orden: z.number().int().min(1).max(12),
  tipo: z.literal('LECTURA'),
  bloques: z.array(bloqueLecturaSchema).max(MAX_BLOQUES).optional(),
});

export const datosLeccionSchema = z.discriminatedUnion('tipo', [
  datosDocumentoSchema, datosVideoSchema, datosEvaluacionSchema, datosLecturaSchema,
]);

export type DatosLeccion = z.infer<typeof datosLeccionSchema>;

export const LETRAS = ['A', 'B', 'C', 'D'] as const;
export const MIN_PREGUNTAS = 5;
export const MAX_PREGUNTAS = 10;

const textoSinNul = (maximo: number) => z.string().trim().min(1).max(maximo)
  .refine((valor) => !valor.includes('\u0000'), 'No puede contener caracteres nulos.');

/** Cuestionario completo: reemplaza las preguntas anteriores. Cuatro opciones A–D y una sola correcta. */
export const datosCuestionarioSchema = z.strictObject({
  preguntas: z.array(z.strictObject({
    enunciado: textoSinNul(300),
    opciones: z.array(textoSinNul(200)).length(4),
    correcta: z.enum(LETRAS),
  })).min(MIN_PREGUNTAS).max(MAX_PREGUNTAS),
});

export type DatosCuestionario = z.infer<typeof datosCuestionarioSchema>;
