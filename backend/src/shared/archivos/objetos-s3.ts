import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
  paginateListObjectsV2,
} from '@aws-sdk/client-s3';

import { env } from '../config/env.js';
import { AppError } from '../http/app-error.js';
import { registrarEvento } from '../log/registro.js';

/** Público: imágenes que se sirven por la CDN. Privado: archivos y grabaciones que solo entrega la API. */
export type Visibilidad = 'publico' | 'privado';

export interface OpcionesObjeto {
  contentType?: string;
  cacheControl?: string;
}

export interface ObjetoListado {
  clave: string;
  tamano: number;
  modificadoEn: Date | null;
}

/** Máximo de claves que admite una petición DeleteObjects. */
const MAX_LOTE = 1000;

function noDisponible(): AppError {
  return new AppError(503, 'El almacén de archivos no está disponible. Reintenta en un momento.', 'ALMACEN_NO_DISPONIBLE');
}

let cliente: S3Client | undefined;

function obtenerCliente(): S3Client {
  const { S3_ENDPOINT: endpoint, S3_ACCESS_KEY_ID: accessKeyId, S3_SECRET_ACCESS_KEY: secretAccessKey } = env;
  if (!endpoint || !accessKeyId || !secretAccessKey) throw noDisponible();
  return (cliente ??= new S3Client({
    endpoint,
    region: env.S3_REGION,
    credentials: { accessKeyId, secretAccessKey },
    // El SDK añade por defecto sumas de comprobación que R2 no admite en todas las operaciones.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    // Sin límite de tiempo, una petición colgada retendría la conexión a PostgreSQL de quien la espera.
    requestHandler: { connectionTimeout: 5_000, requestTimeout: 30_000, throwOnRequestTimeout: true },
  }));
}

/** Un bucket mal escrito también da 404, pero es un fallo de configuración: no significa que falte el objeto. */
function noExiste(error: unknown): boolean {
  return error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404 && error.name !== 'NoSuchBucket';
}

/** Traduce cualquier fallo a un 503 y registra solo su tipo: el detalle del SDK incluye la petición firmada. */
async function pedir<T>(operacion: string, accion: (s3: S3Client) => Promise<T>): Promise<T> {
  try {
    return await accion(obtenerCliente());
  } catch (error) {
    const estado = error instanceof S3ServiceException ? error.$metadata.httpStatusCode : undefined;
    registrarEvento('almacen_objetos.fallo', { operacion, error: (error as Error).name, estado }, 'error');
    throw noDisponible();
  }
}

/**
 * Almacén de objetos estándar S3 (ADR-008); en producción, Cloudflare R2. Cambiar de proveedor solo cambia las variables S3_*.
 * SEAM PARA PRUEBAS: con `activoEnPruebas` y sustituyendo sus métodos no hace falta red; por eso siempre se llama
 * `objetosS3.<método>(…)`, sin desestructurar.
 */
export const objetosS3 = {
  activoEnPruebas: false,

  activo(): boolean {
    return env.ALMACEN_OBJETOS === 's3' && (env.NODE_ENV !== 'test' || objetosS3.activoEnPruebas);
  },

  bucketDe(visibilidad: Visibilidad): string {
    const bucket = visibilidad === 'publico' ? env.S3_BUCKET_PUBLICO : env.S3_BUCKET_PRIVADO;
    if (!bucket) throw noDisponible();
    return bucket;
  },

  urlPublica(clave: string): string | null {
    return objetosS3.activo() && env.MEDIA_PUBLIC_URL ? `${env.MEDIA_PUBLIC_URL}/${clave}` : null;
  },

  async guardar(visibilidad: Visibilidad, clave: string, bytes: Buffer, opciones: OpcionesObjeto = {}): Promise<void> {
    await pedir('guardar', (s3) =>
      s3.send(
        new PutObjectCommand({
          Bucket: objetosS3.bucketDe(visibilidad),
          Key: clave,
          Body: bytes,
          ContentType: opciones.contentType,
          CacheControl: opciones.cacheControl,
        }),
      ),
    );
  },

  /** Bytes del objeto; null si no existe. */
  leer(visibilidad: Visibilidad, clave: string): Promise<Buffer | null> {
    return pedir('leer', async (s3) => {
      try {
        const { Body } = await s3.send(new GetObjectCommand({ Bucket: objetosS3.bucketDe(visibilidad), Key: clave }));
        return Buffer.from(await Body!.transformToByteArray());
      } catch (error) {
        if (noExiste(error)) return null;
        throw error;
      }
    });
  },

  /** Tamaño del objeto sin descargarlo; null si no existe. */
  existe(visibilidad: Visibilidad, clave: string): Promise<{ tamano: number } | null> {
    return pedir('existe', async (s3) => {
      try {
        const { ContentLength } = await s3.send(new HeadObjectCommand({ Bucket: objetosS3.bucketDe(visibilidad), Key: clave }));
        return { tamano: ContentLength ?? 0 };
      } catch (error) {
        if (noExiste(error)) return null;
        throw error;
      }
    });
  },

  /** Idempotente: S3 responde igual si el objeto ya no existe. */
  async eliminar(visibilidad: Visibilidad, clave: string): Promise<void> {
    await pedir('eliminar', (s3) => s3.send(new DeleteObjectCommand({ Bucket: objetosS3.bucketDe(visibilidad), Key: clave })));
  },

  async eliminarLote(visibilidad: Visibilidad, claves: string[]): Promise<void> {
    for (let i = 0; i < claves.length; i += MAX_LOTE) {
      await pedir('eliminarLote', async (s3) => {
        const { Errors } = await s3.send(
          new DeleteObjectsCommand({
            Bucket: objetosS3.bucketDe(visibilidad),
            Delete: { Objects: claves.slice(i, i + MAX_LOTE).map((Key) => ({ Key })), Quiet: true },
          }),
        );
        // La respuesta es 200 aunque algunas claves no se hayan podido borrar.
        if (Errors?.length) throw new Error(`Quedaron ${Errors.length} objetos sin borrar.`);
      });
    }
  },

  listar(visibilidad: Visibilidad, prefijo: string): Promise<ObjetoListado[]> {
    return pedir('listar', async (client) => {
      const objetos: ObjetoListado[] = [];
      for await (const pagina of paginateListObjectsV2({ client }, { Bucket: objetosS3.bucketDe(visibilidad), Prefix: prefijo })) {
        for (const { Key, Size, LastModified } of pagina.Contents ?? []) {
          if (Key) objetos.push({ clave: Key, tamano: Size ?? 0, modificadoEn: LastModified ?? null });
        }
      }
      return objetos;
    });
  },
};
