import { useState } from 'react'
import { useCrearCurso } from '../../../application/hooks/useCrearCurso'
import { useCategorias } from '../../../application/hooks/useCursos'
import { Button } from '../../componentes/ui/Button'
import { Card, CardContent, CardFooter } from '../../componentes/ui/Card'
import { Input, Label } from '../../componentes/ui/Input'

const PASOS_INFO = [
  { numero: 1, nombre: 'Curso', descripcion: 'Título, categoría y nivel' },
  { numero: 2, nombre: 'Secciones', descripcion: 'Estructura del curso' },
  { numero: 3, nombre: 'Videos', descripcion: 'Subir videos (3-4 min c/u)' },
  { numero: 4, nombre: 'Documentos', descripcion: 'Material de apoyo' },
  { numero: 5, nombre: 'Preguntas', descripcion: 'Banco de 20 preguntas' },
  { numero: 6, nombre: 'Actividades', descripcion: 'Ejercicios interactivos' },
  { numero: 7, nombre: 'Publicar', descripcion: 'Revisar y publicar' },
]

type DatosFormulario = {
  titulo: string
  descripcion: string
  nivel: 'BASICO' | 'INTERMEDIO'
  id_categoria: number
  secciones: { titulo: string }[]
  videos: { idSeccion: number; titulo: string }[]
  documentos: { titulo: string }[]
  preguntas: { enunciado: string; opciones: { texto: string; es_correcta: boolean }[] }[]
  actividades: { idSeccion: number; titulo: string; tipo: string }[]
}

export default function PaginaInstructorCrearCurso() {
  const { data: categorias } = useCategorias()
  const { pasos, pasoActual, enviando, errorGlobal, ejecutar } = useCrearCurso()

  const [form, setForm] = useState<DatosFormulario>({
    titulo: '',
    descripcion: '',
    nivel: 'BASICO',
    id_categoria: 0,
    secciones: [{ titulo: '' }],
    videos: [],
    documentos: [{ titulo: '' }],
    preguntas: [],
    actividades: [],
  })
  const [pasoInterfaz, setPasoInterfaz] = useState(0)

  const paso = pasoInterfaz + 1

  function actualizarForm<T>(campo: string, valor: T) {
    setForm(prev => ({ ...prev, [campo]: valor }))
  }

  function irAlPaso(idx: number) {
    if (idx <= pasoActual + 1) setPasoInterfaz(idx)
  }

  function agregarSeccion() {
    setForm(prev => ({ ...prev, secciones: [...prev.secciones, { titulo: '' }] }))
  }
  function quitarSeccion(idx: number) {
    setForm(prev => ({ ...prev, secciones: prev.secciones.filter((_, i) => i !== idx) }))
  }

  function agregarPregunta() {
    setForm(prev => ({
      ...prev,
      preguntas: [...prev.preguntas, { enunciado: '', opciones: [
        { texto: '', es_correcta: false },
        { texto: '', es_correcta: false },
        { texto: '', es_correcta: false },
        { texto: '', es_correcta: false },
      ]}]
    }))
  }

  function validarPasoActual(): string | null {
    switch (paso) {
      case 1:
        if (!form.titulo.trim()) return 'El título es obligatorio'
        if (!form.id_categoria) return 'Selecciona una categoría'
        return null
      case 2:
        if (form.secciones.length === 0) return 'Agrega al menos una sección'
        if (form.secciones.some(s => !s.titulo.trim())) return 'Todas las secciones deben tener título'
        return null
      case 5:
        return null
      default:
        return null
    }
  }

  async function handleSiguiente() {
    const error = validarPasoActual()
    if (error) return alert(error)

    if (paso === 7) {
      const datos = {
        ...form,
        secciones: form.secciones.map((s, i) => ({ ...s, orden: i + 1 })),
        documentos: form.documentos.filter(d => d.titulo.trim()),
        preguntas: form.preguntas.filter(p => p.enunciado.trim()),
      }
      await ejecutar(datos)
      return
    }

    setPasoInterfaz(prev => Math.min(prev + 1, 6))
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <h1 className="text-xl font-bold text-brand-dark mb-6">Crear nuevo curso</h1>

      <div className="flex gap-8">
        {/* Stepper lateral */}
        <nav className="hidden md:block w-56 shrink-0 space-y-1">
          {PASOS_INFO.map((p, idx) => {
            const activo = pasoInterfaz === idx
            const completado = idx < pasoActual + 1
            const permitido = idx <= pasoActual + 1
            return (
              <button
                key={p.numero}
                disabled={!permitido && !completado}
                onClick={() => irAlPaso(idx)}
                className={`w-full text-left px-4 py-3 rounded-lg text-sm transition-colors ${
                  activo ? 'bg-primary text-white font-medium' :
                  completado ? 'bg-soft-lilac/30 text-brand-dark' :
                  'text-neutral-text hover:bg-muted cursor-pointer'
                } ${!permitido ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                <span className="font-bold mr-2">{completado ? '✓' : p.numero}</span>
                {p.nombre}
                <span className="block text-[11px] opacity-70 mt-0.5">{p.descripcion}</span>
              </button>
            )
          })}
        </nav>

        {/* Contenido del paso */}
        <div className="flex-1 min-w-0">
          <Card>
            <CardContent className="p-6 space-y-6">
              {paso === 1 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-brand-dark">Información del curso</h2>
                  <div>
                    <Label htmlFor="titulo">Título del curso</Label>
                    <Input id="titulo" value={form.titulo} onChange={e => actualizarForm('titulo', e.target.value)} placeholder="Ej: Violencia de Género: Conceptos Básicos" />
                  </div>
                  <div>
                    <Label htmlFor="descripcion">Descripción</Label>
                    <textarea id="descripcion" value={form.descripcion} onChange={e => actualizarForm('descripcion', e.target.value)} placeholder="Describe el contenido del curso..." className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm text-brand-dark placeholder:text-neutral-text focus:outline-none focus:ring-2 focus:ring-ring min-h-[100px]" />
                  </div>
                  <div>
                    <Label htmlFor="categoria">Categoría</Label>
                    <select id="categoria" value={form.id_categoria} onChange={e => actualizarForm('id_categoria', parseInt(e.target.value))} className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm text-brand-dark focus:outline-none focus:ring-2 focus:ring-ring">
                      <option value={0}>Seleccionar...</option>
                      {categorias?.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="nivel">Nivel</Label>
                    <select id="nivel" value={form.nivel} onChange={e => actualizarForm('nivel', e.target.value)} className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm text-brand-dark focus:outline-none focus:ring-2 focus:ring-ring">
                      <option value="BASICO">Básico</option>
                      <option value="INTERMEDIO">Intermedio</option>
                    </select>
                  </div>
                </div>
              )}

              {paso === 2 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-brand-dark">Secciones del curso</h2>
                    <Button variant="outline" size="sm" onClick={agregarSeccion}>+ Agregar sección</Button>
                  </div>
                  {form.secciones.map((sec, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <span className="text-sm text-neutral-text shrink-0">{idx + 1}.</span>
                      <Input value={sec.titulo} onChange={e => { const s = [...form.secciones]; s[idx] = { ...s[idx], titulo: e.target.value }; actualizarForm('secciones', s) }} placeholder="Nombre de la sección" />
                      {form.secciones.length > 1 && (
                        <Button variant="ghost" size="sm" onClick={() => quitarSeccion(idx)} className="text-error">✕</Button>
                      )}
                    </div>
                  ))}
                  <p className="text-xs text-neutral-text">Ej: Conceptos, Situaciones, Reconocer acosadores, Cómo actuar</p>
                </div>
              )}

              {paso === 3 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-brand-dark">Videos por sección</h2>
                  <p className="text-sm text-neutral-text">Cada video debe durar entre 3 y 4 minutos. La duración total del curso debe ser de 15 a 20 minutos.</p>
                  {form.secciones.map((sec, idx) => (
                    <div key={idx} className="border border-border rounded-lg p-4">
                      <p className="font-medium text-brand-dark text-sm mb-2">{sec.titulo || `Sección ${idx + 1}`}</p>
                      <Input placeholder="Título del video (opcional si se sube después)" onChange={e => {
                        const v = [...form.videos]; const existente = v.findIndex(x => x.idSeccion === idx)
                        if (existente >= 0) v[existente] = { ...v[existente], titulo: e.target.value }
                        else v.push({ idSeccion: idx, titulo: e.target.value })
                        actualizarForm('videos', v)
                      }} />
                    </div>
                  ))}
                </div>
              )}

              {paso === 4 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-brand-dark">Documentos de apoyo</h2>
                  <p className="text-sm text-neutral-text">Sube PDF, DOCX o imágenes como material complementario.</p>
                  {form.documentos.map((doc, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <Input value={doc.titulo} onChange={e => { const d = [...form.documentos]; d[idx] = { ...d[idx], titulo: e.target.value }; actualizarForm('documentos', d) }} placeholder="Nombre del documento" />
                    </div>
                  ))}
                  <Button variant="outline" size="sm" onClick={() => actualizarForm('documentos', [...form.documentos, { titulo: '' }])}>+ Agregar documento</Button>
                </div>
              )}

              {paso === 5 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-brand-dark">Banco de preguntas</h2>
                    <Button variant="outline" size="sm" onClick={agregarPregunta}>+ Agregar pregunta</Button>
                  </div>
                  <p className="text-sm text-neutral-text">Cada curso debe tener al menos 20 preguntas. Por cada pregunta: enunciado + 4 opciones (1 correcta).</p>
                  <div className="space-y-6 max-h-[500px] overflow-y-auto pr-2">
                    {form.preguntas.map((preg, pIdx) => (
                      <div key={pIdx} className="border border-border rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-brand-dark">Pregunta {pIdx + 1}</span>
                          <Button variant="ghost" size="sm" onClick={() => actualizarForm('preguntas', form.preguntas.filter((_, i) => i !== pIdx))} className="text-error text-xs">Eliminar</Button>
                        </div>
                        <Input value={preg.enunciado} onChange={e => {
                          const p = [...form.preguntas]; p[pIdx] = { ...p[pIdx], enunciado: e.target.value }; actualizarForm('preguntas', p)
                        }} placeholder="Enunciado de la pregunta" />
                        {preg.opciones.map((op, oIdx) => (
                          <div key={oIdx} className="flex items-center gap-2">
                            <input type="radio" name={`correcta-${pIdx}`} checked={op.es_correcta} onChange={() => {
                              const p = [...form.preguntas]; p[pIdx] = { ...p[pIdx], opciones: p[pIdx].opciones.map((o, i) => ({ ...o, es_correcta: i === oIdx })) }; actualizarForm('preguntas', p)
                            }} className="accent-primary" />
                            <Input value={op.texto} onChange={e => {
                              const p = [...form.preguntas]; p[pIdx].opciones[oIdx] = { ...p[pIdx].opciones[oIdx], texto: e.target.value }; actualizarForm('preguntas', p)
                            }} placeholder={`Opción ${oIdx + 1}`} />
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {paso === 6 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-brand-dark">Actividades interactivas</h2>
                  <p className="text-sm text-neutral-text">Agrega actividades como casos prácticos, reflexiones o ejercicios de ordenar pasos.</p>
                  {form.secciones.map((sec, idx) => (
                    <div key={idx} className="border border-border rounded-lg p-4 flex items-center gap-4">
                      <span className="text-sm font-medium text-brand-dark flex-1">{sec.titulo || `Sección ${idx + 1}`}</span>
                      <select value={form.actividades.find(a => a.idSeccion === idx)?.tipo || ''} onChange={e => {
                        const a = form.actividades.filter(x => x.idSeccion !== idx)
                        actualizarForm('actividades', [...a, { idSeccion: idx, titulo: `Actividad - ${sec.titulo || idx}`, tipo: e.target.value }])
                      }} className="rounded-lg border border-border bg-transparent px-3 py-2 text-sm text-brand-dark focus:outline-none focus:ring-2 focus:ring-ring">
                        <option value="">Sin actividad</option>
                        <option value="escenario_decision">Caso práctico / Escenario de decisión</option>
                        <option value="verdadero_falso">Verdadero/Falso</option>
                        <option value="reflexion_abierta">Reflexión abierta</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}

              {paso === 7 && (
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-brand-dark">Revisar y publicar</h2>
                  <div className="space-y-2 text-sm">
                    <p><strong>Título:</strong> {form.titulo}</p>
                    <p><strong>Categoría:</strong> {categorias?.find(c => c.id === form.id_categoria)?.nombre || 'Sin categoría'}</p>
                    <p><strong>Nivel:</strong> {form.nivel === 'BASICO' ? 'Básico' : 'Intermedio'}</p>
                    <p><strong>Secciones:</strong> {form.secciones.filter(s => s.titulo.trim()).length}</p>
                    <p><strong>Preguntas:</strong> {form.preguntas.length}</p>
                    <p><strong>Actividades:</strong> {form.actividades.length}</p>
                  </div>
                  <p className="text-sm text-neutral-text">Al publicar, el curso pasará de BORRADOR → EN_REVISIÓN → PUBLICADO.</p>

                  {/* Resumen de pasos */}
                  <div className="space-y-2 mt-4">
                    {pasos.map(p => (
                      <div key={p.numero} className="flex items-center gap-3 text-sm">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          p.estado === 'completado' ? 'bg-green-100 text-green-700' :
                          p.estado === 'error' ? 'bg-red-100 text-red-700' :
                          p.estado === 'activo' ? 'bg-primary/10 text-primary' :
                          'bg-muted text-neutral-text'
                        }`}>
                          {p.estado === 'completado' ? '✓' : p.estado === 'error' ? '✕' : p.numero}
                        </span>
                        <span className={p.estado === 'error' ? 'text-error' : 'text-brand-dark'}>{p.nombre}</span>
                        {p.error && <span className="text-error text-xs ml-auto">{p.error}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Errores */}
              {errorGlobal && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{errorGlobal}</div>
              )}

            </CardContent>
            <CardFooter className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setPasoInterfaz(prev => Math.max(prev - 1, 0))} disabled={pasoInterfaz === 0}>
                Anterior
              </Button>
              <div className="flex items-center gap-2">
                <span className="text-xs text-neutral-text">Paso {paso} de 7</span>
                <Button variant="accent" onClick={handleSiguiente} disabled={enviando}>
                  {enviando ? 'Procesando...' : paso === 7 ? 'Publicar curso' : 'Siguiente'}
                </Button>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>

      {/* Stepper móvil */}
      <div className="md:hidden flex gap-1 mt-4 justify-center">
        {PASOS_INFO.map((p, idx) => (
          <button
            key={p.numero}
            onClick={() => irAlPaso(idx)}
            className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center transition-colors ${
              pasoInterfaz === idx ? 'bg-primary text-white' :
              idx <= pasoActual + 1 ? 'bg-soft-lilac/50 text-brand-dark' :
              'bg-muted text-neutral-text opacity-40'
            }`}
            disabled={idx > pasoActual + 1}
          >
            {idx <= pasoActual + 1 ? '✓' : p.numero}
          </button>
        ))}
      </div>
    </div>
  )
}
