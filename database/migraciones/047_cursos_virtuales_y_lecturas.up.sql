-- 047 · Cursos virtuales MMO y lecciones LECTURA (up) — ADR-007
-- 1. Cuatro metadatos pedagógicos opcionales en curso (100 % virtual: sin sede, horarios ni asistencia).
-- 2. Tipo de lección LECTURA con contenido en bloques JSON tipados: la API valida la forma de cada bloque (Zod);
--    aquí se garantiza que es una lista de hasta 30 y que solo la usa LECTURA.
-- No crea objetos nuevos: curso y leccion conservan sus privilegios. Las imágenes de los bloques reutilizan el
-- almacén de fotos y portadas (archivo_binario, 040).
-- Ejecutar con postgres.
SET client_encoding = 'UTF8';
BEGIN;
SET LOCAL lock_timeout = '10s';
DO $$ BEGIN
  IF (SELECT version FROM public.schema_migraciones ORDER BY orden DESC LIMIT 1) IS DISTINCT FROM '046' THEN
    RAISE EXCEPTION 'Aplica primero la migración 046.';
  END IF;
END $$;
SET LOCAL ROLE learnity_owner;

ALTER TABLE public.curso
  ADD COLUMN enfoques text[] NOT NULL DEFAULT '{}'::text[]
    CONSTRAINT curso_enfoques_maximo CHECK (cardinality(enfoques) <= 8),
  ADD COLUMN publico_objetivo varchar(200),
  ADD COLUMN duracion_estimada_min integer
    CONSTRAINT curso_duracion_estimada_valida CHECK (duracion_estimada_min IS NULL OR duracion_estimada_min BETWEEN 1 AND 6000),
  ADD COLUMN programa varchar(120);

-- LECTURA no puede tener vídeo: ya lo impiden leccion_youtube_video_id_valido (027) y leccion_fuente_video (044), que
-- reservan ambas fuentes a VIDEO. id_archivo queda permitido como material de apoyo, igual que en VIDEO.
ALTER TABLE public.leccion DROP CONSTRAINT leccion_tipo_check;
ALTER TABLE public.leccion
  ADD CONSTRAINT leccion_tipo_check CHECK (tipo IN ('VIDEO', 'DOCUMENTO', 'EVALUACION', 'LECTURA')),
  ADD COLUMN bloques jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- CASE: jsonb_array_length falla (no devuelve false) si el valor no es una lista.
  ADD CONSTRAINT leccion_bloques_lista CHECK (
    CASE WHEN jsonb_typeof(bloques) = 'array' THEN jsonb_array_length(bloques) <= 30 ELSE false END),
  ADD CONSTRAINT leccion_bloques_solo_lectura CHECK (tipo = 'LECTURA' OR bloques = '[]'::jsonb);

-- Igual que en la 044, más LECTURA: disponible con al menos un bloque.
CREATE OR REPLACE FUNCTION public.leccion_disponible(l public.leccion) RETURNS boolean
LANGUAGE sql STABLE SET search_path = pg_catalog, public AS $$
 SELECT (l.tipo = 'VIDEO' AND (l.youtube_video_id IS NOT NULL OR l.id_grabacion IS NOT NULL))
     OR (l.tipo = 'DOCUMENTO' AND l.id_archivo IS NOT NULL)
     OR (l.tipo = 'EVALUACION' AND (SELECT count(*) FROM evaluacion e JOIN pregunta p USING(id_evaluacion)
                                      WHERE e.id_leccion = l.id_leccion) >= 5)
     OR (l.tipo = 'LECTURA' AND jsonb_typeof(l.bloques) = 'array' AND jsonb_array_length(l.bloques) >= 1);
$$;
RESET ROLE;
INSERT INTO public.schema_migraciones(version, nombre) VALUES ('047', 'cursos_virtuales_y_lecturas');
COMMIT;
