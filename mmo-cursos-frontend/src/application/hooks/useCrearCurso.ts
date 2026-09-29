import { useState, useCallback } from 'react'
import { cursosAdaptador, seccionesAdaptador, itemsAdaptador } from '../../infrastructure/adaptadores/cursosAdaptador'
import { videosAdaptador, documentosAdaptador, actividadesAdaptador, quizzesAdaptador } from '../../infrastructure/adaptadores/contenidoAdaptador'
import type { NivelCurso, TipoActividad, ConfigEscenarioDecision, ConfigVerdaderoFalso, ConfigReflexionAbierta } from '../../domain/entidades'

export type EstadoPaso = 'pendiente' | 'activo' | 'completado' | 'error'

export interface PasoCreacion {
  numero: number
  nombre: string
  estado: EstadoPaso
  error?: string
}

export interface DatosCurso {
  titulo: string
  descripcion: string
  nivel: NivelCurso
  id_categoria: number
  secciones: { titulo: string; orden: number }[]
  videos: { idSeccion: number; titulo: string; archivo?: File }[]
  documentos: { titulo: string; archivo?: File }[]
  preguntas: { enunciado: string; opciones: { texto: string; es_correcta: boolean }[] }[]
  actividades: { idSeccion: number; titulo: string; tipo: string }[]
}

const PASOS = [
  { numero: 1, nombre: 'Crear curso' },
  { numero: 2, nombre: 'Agregar secciones' },
  { numero: 3, nombre: 'Subir videos' },
  { numero: 4, nombre: 'Cargar documentos' },
  { numero: 5, nombre: 'Banco de preguntas' },
  { numero: 6, nombre: 'Actividades interactivas' },
  { numero: 7, nombre: 'Publicar curso' },
]

export function useCrearCurso() {
  const [pasos, setPasos] = useState<PasoCreacion[]>(
    PASOS.map(p => ({ ...p, estado: 'pendiente' as EstadoPaso }))
  )
  const [pasoActual, setPasoActual] = useState(0)
  const [enviando, setEnviando] = useState(false)
  const [errorGlobal, setErrorGlobal] = useState<string | null>(null)
  const [idCurso, setIdCurso] = useState<number | null>(null)

  function actualizarEstadoPaso(numero: number, estado: EstadoPaso, error?: string) {
    setPasos(prev => prev.map(p =>
      p.numero === numero ? { ...p, estado, error } : p
    ))
  }

  const manejarError = useCallback((pasoNum: number, mensaje: string) => {
    actualizarEstadoPaso(pasoNum, 'error', mensaje)
    setEnviando(false)
    setErrorGlobal(`Paso ${pasoNum} falló: ${mensaje}`)
  }, [])

  const ejecutar = useCallback(async (datos: DatosCurso) => {
    setEnviando(true)
    setErrorGlobal(null)
    setPasos(PASOS.map(p => ({ ...p, estado: 'pendiente' as EstadoPaso })))
    setIdCurso(null)

    const idsSecciones: Record<number, number> = {}
    let idCursoLocal: number

    try {
      actualizarEstadoPaso(1, 'activo')
      const curso = await cursosAdaptador.crear({
        titulo: datos.titulo,
        descripcion: datos.descripcion,
        nivel: datos.nivel,
        id_categoria: datos.id_categoria,
      })
      idCursoLocal = curso.id
      setIdCurso(curso.id)
      actualizarEstadoPaso(1, 'completado')
      setPasoActual(1)
    } catch (e) {
      manejarError(1, (e as Error).message)
      return
    }

    try {
      actualizarEstadoPaso(2, 'activo')
      for (let i = 0; i < datos.secciones.length; i++) {
        const sec = await seccionesAdaptador.crear(idCursoLocal!, {
          titulo: datos.secciones[i].titulo,
          orden: datos.secciones[i].orden || (i + 1),
        })
        idsSecciones[i] = sec.id
      }
      actualizarEstadoPaso(2, 'completado')
      setPasoActual(2)
    } catch (e) {
      manejarError(2, (e as Error).message)
      return
    }

    try {
      actualizarEstadoPaso(3, 'activo')
      for (const video of datos.videos) {
        const idSeccion = idsSecciones[video.idSeccion]
        if (idSeccion == null) continue

        const item = await itemsAdaptador.crear(idSeccion, {
          titulo: video.titulo,
          tipo: 'VIDEO',
        })

        if (video.archivo) {
          const { url_subida } = await videosAdaptador.solicitarUrlSubida(item.id)
          await fetch(url_subida, { method: 'PUT', body: video.archivo })
          await videosAdaptador.confirmarSubida(item.id)
        }
      }
      actualizarEstadoPaso(3, 'completado')
      setPasoActual(3)
    } catch (e) {
      manejarError(3, (e as Error).message)
      return
    }

    try {
      actualizarEstadoPaso(4, 'activo')
      for (const doc of datos.documentos) {
        const item = await itemsAdaptador.crear(idCursoLocal!, {
          titulo: doc.titulo,
          tipo: 'DOCUMENTO',
        })

        if (doc.archivo) {
          const { url_subida } = await documentosAdaptador.solicitarUrlSubida(item.id, {})
          await fetch(url_subida, { method: 'PUT', body: doc.archivo })
          await documentosAdaptador.confirmarSubida(item.id, doc.archivo.name)
        }
      }
      actualizarEstadoPaso(4, 'completado')
      setPasoActual(4)
    } catch (e) {
      manejarError(4, (e as Error).message)
      return
    }

    try {
      actualizarEstadoPaso(5, 'activo')
      const secciones = await seccionesAdaptador.listar(idCursoLocal!)
      let idQuiz: number | null = null
      for (const sec of secciones) {
        const items = await itemsAdaptador.listar(sec.id)
        const quizItem = items.find(i => i.tipo === 'QUIZ')
        if (quizItem && quizItem.quiz?.id) {
          idQuiz = quizItem.quiz.id
          break
        }
      }

      if (idQuiz && datos.preguntas.length > 0) {
        await quizzesAdaptador.agregarPreguntasBulk(idQuiz, { preguntas: datos.preguntas })
      }
      actualizarEstadoPaso(5, 'completado')
      setPasoActual(5)
    } catch (e) {
      manejarError(5, (e as Error).message)
      return
    }

    try {
      actualizarEstadoPaso(6, 'activo')
      for (const act of datos.actividades) {
        const idSeccion = idsSecciones[act.idSeccion]
        if (idSeccion == null) continue

        const item = await itemsAdaptador.crear(idSeccion, {
          titulo: act.titulo,
          tipo: 'ACTIVIDAD_INTERACTIVA',
        })

        const configActividad: ConfigEscenarioDecision | ConfigVerdaderoFalso | ConfigReflexionAbierta =
          act.tipo === 'escenario_decision' ? { situacion: 'Por definir', opciones: [] } :
          act.tipo === 'verdadero_falso' ? { enunciado: 'Por definir', es_verdadero: true, explicacion: '' } :
          { pregunta: 'Por definir', guia_respuesta: '' }
        await actividadesAdaptador.actualizar(item.id, act.tipo as TipoActividad, configActividad)
      }
      actualizarEstadoPaso(6, 'completado')
      setPasoActual(6)
    } catch (e) {
      manejarError(6, (e as Error).message)
      return
    }

    try {
      actualizarEstadoPaso(7, 'activo')
      await cursosAdaptador.publicar(idCursoLocal!)
      actualizarEstadoPaso(7, 'completado')
      setPasoActual(7)
    } catch (e) {
      manejarError(7, (e as Error).message)
      return
    }

    setEnviando(false)
  }, [manejarError])

  const limpiar = useCallback(() => {
    setPasos(PASOS.map(p => ({ ...p, estado: 'pendiente' as EstadoPaso })))
    setPasoActual(0)
    setEnviando(false)
    setErrorGlobal(null)
    setIdCurso(null)
  }, [])

  return {
    pasos,
    pasoActual,
    enviando,
    errorGlobal,
    ejecutar,
    limpiar,
    idCurso,
  }
}
