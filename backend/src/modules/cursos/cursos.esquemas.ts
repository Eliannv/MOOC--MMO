import { z } from 'zod';
import { idRuta, textoSeguro } from '../../shared/http/esquemas.js';
import { esUrlImagen } from './imagen-url.js';
import {
  datosCuestionarioSchema,
  datosLeccionSchema,
  datosModuloSchema,
  type DatosCuestionario,
  type DatosLeccion,
  type DatosModulo,
} from './temario/temario.esquemas.js';

export const idCursoRuta = z.object({ id: idRuta }).transform(({ id }) => id);

const textoOpcional = (maximo: number) =>
  z.string().trim().max(maximo).default('');

const listaTextos = z.array(
  z.string().trim().min(1).max(200),
).max(10).default([]);

/**
 * Regla única de portada (ADR-011, 11.8): la misma al guardar un curso y al comprobar
 * si está completo para enviarlo a revisión o aprobarlo.
 */
export function esPortadaValida(valor: string): boolean {
  return esUrlImagen(valor, 255, ['http:', 'https:']);
}

const portada = z.string().trim().max(255)
  .refine((valor) => !valor || esPortadaValida(valor), 'Indica una URL o ruta pública válida.');

/** Texto opcional que se guarda como NULL si llega vacío. */
const textoONulo = (maximo: number) =>
  textoSeguro().trim().max(maximo).nullable().transform((valor) => valor || null).optional();

/** Etiquetas sin repetir (sin distinguir mayúsculas): se conserva la primera. */
const enfoques = z.array(textoSeguro().trim().min(2).max(60)).max(8).transform((lista) => {
  const claves = lista.map((valor) => valor.toLocaleLowerCase('es'));
  return lista.filter((_, i) => claves.indexOf(claves[i]!) === i);
});

export const datosCursoSchema = z.strictObject({
  titulo: z.string().trim().min(1).max(150),
  subtitulo: textoOpcional(200),
  descripcion: textoOpcional(10000),
  categoriaId: z.number().int().positive(),
  nivel: z.enum([
    'PRINCIPIANTE',
    'INTERMEDIO',
    'AVANZADO',
  ]),
  portadaUrl: portada.default(''),
  objetivos: listaTextos,
  requisitos: listaTextos,
  // Metadatos pedagógicos (047): omitir uno al editar conserva el guardado; `null` (o `[]`) lo borra.
  enfoques: enfoques.optional(),
  publicoObjetivo: textoONulo(200),
  duracionEstimadaMin: z.number().int().min(1).max(6000).nullable().optional(),
  programa: textoONulo(120),
});

export type DatosCurso = z.infer<typeof datosCursoSchema>;
export { datosModuloSchema, datosLeccionSchema, datosCuestionarioSchema };
export type { DatosModulo, DatosLeccion, DatosCuestionario };
