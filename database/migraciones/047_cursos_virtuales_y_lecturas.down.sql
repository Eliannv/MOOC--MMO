SET client_encoding = 'UTF8';
BEGIN;
SET LOCAL lock_timeout = '10s';
DO $$ BEGIN
  IF (SELECT version FROM public.schema_migraciones ORDER BY orden DESC LIMIT 1) IS DISTINCT FROM '047' THEN
    RAISE EXCEPTION 'Solo se puede revertir la última migración aplicada.';
  END IF;
END $$;
SET LOCAL ROLE learnity_owner;
-- Revertir elimina los enfoques, el público objetivo, la duración estimada y el programa guardados. Realizar respaldo antes.
-- Las lecciones LECTURA no caben en el esquema anterior: no se borran en silencio, la reversión se detiene.
DO $$ BEGIN
  IF EXISTS (SELECT FROM public.leccion WHERE tipo = 'LECTURA') THEN
    RAISE EXCEPTION 'Hay lecciones LECTURA: respáldalas y elimínalas antes de revertir la 047.';
  END IF;
END $$;

-- Definición de la 044.
CREATE OR REPLACE FUNCTION public.leccion_disponible(l public.leccion) RETURNS boolean
LANGUAGE sql STABLE SET search_path = pg_catalog, public AS $$
 SELECT (l.tipo = 'VIDEO' AND (l.youtube_video_id IS NOT NULL OR l.id_grabacion IS NOT NULL))
     OR (l.tipo = 'DOCUMENTO' AND l.id_archivo IS NOT NULL)
     OR (l.tipo = 'EVALUACION' AND (SELECT count(*) FROM evaluacion e JOIN pregunta p USING(id_evaluacion)
                                      WHERE e.id_leccion = l.id_leccion) >= 5);
$$;

ALTER TABLE public.leccion
  DROP CONSTRAINT leccion_bloques_solo_lectura,
  DROP CONSTRAINT leccion_bloques_lista,
  DROP COLUMN bloques,
  DROP CONSTRAINT leccion_tipo_check;
ALTER TABLE public.leccion
  ADD CONSTRAINT leccion_tipo_check CHECK (tipo IN ('VIDEO', 'DOCUMENTO', 'EVALUACION'));
ALTER TABLE public.curso
  DROP COLUMN enfoques,
  DROP COLUMN publico_objetivo,
  DROP COLUMN duracion_estimada_min,
  DROP COLUMN programa;
RESET ROLE;
DELETE FROM public.schema_migraciones WHERE version = '047';
COMMIT;
