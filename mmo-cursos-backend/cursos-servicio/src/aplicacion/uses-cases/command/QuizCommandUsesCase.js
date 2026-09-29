import Pregunta from '../../../dominio/entidades/Pregunta.js'
import OpcionPregunta from '../../../dominio/entidades/OpcionPregunta.js'

const MIN_PREGUNTAS_POR_CURSO = 20
const MAX_PREGUNTAS_POR_QUIZ = 50

export default class QuizCommandUsesCase {
    constructor(adaptadorBDSalida, adaptadorQuerySalida) {
        this.adaptadorBDSalida = adaptadorBDSalida
        this.adaptadorQuerySalida = adaptadorQuerySalida
    }

    async agregarPregunta(dtoPregunta) {
        if (!dtoPregunta.getIdQuiz()) {
            return { estado: 'error', resultado: 'El id_quiz es requerido' }
        }

        const total = await this.adaptadorQuerySalida.contarPreguntas(dtoPregunta.getIdQuiz())
        if (total >= MAX_PREGUNTAS_POR_QUIZ) {
            return { estado: 'error', resultado: `El quiz ya tiene el máximo de ${MAX_PREGUNTAS_POR_QUIZ} preguntas` }
        }

        const pregunta = new Pregunta(null, dtoPregunta.getIdQuiz(), dtoPregunta.getEnunciado(), dtoPregunta.getOrden())
        const opciones = dtoPregunta.getOpciones().map(o => new OpcionPregunta(null, null, o.texto, o.es_correcta))

        const resultado = await this.adaptadorBDSalida.agregarPregunta(pregunta, opciones)
        console.log('Pregunta agregada al quiz en caso de uso')
        return resultado
    }

    async agregarPreguntasBulk(idQuiz, preguntasDto) {
        if (!idQuiz) {
            return { estado: 'error', resultado: 'El id_quiz es requerido' }
        }

        if (!preguntasDto || !Array.isArray(preguntasDto) || preguntasDto.length === 0) {
            return { estado: 'error', resultado: 'Se requiere un array de preguntas' }
        }

        const total = await this.adaptadorQuerySalida.contarPreguntas(idQuiz)
        const disponibles = MAX_PREGUNTAS_POR_QUIZ - total
        if (preguntasDto.length > disponibles) {
            return { estado: 'error', resultado: `Solo ${disponibles} espacios disponibles en el quiz (máx ${MAX_PREGUNTAS_POR_QUIZ})` }
        }

        const preguntas = preguntasDto.map((dto, i) => ({
            entidad: new Pregunta(null, idQuiz, dto.enunciado, dto.orden || (i + 1)),
            opciones: (dto.opciones || []).map(o => new OpcionPregunta(null, null, o.texto, o.es_correcta))
        }))

        const resultado = await this.adaptadorBDSalida.agregarPreguntasBulk(idQuiz, preguntas)
        if (resultado.estado === 'ok') {
            console.log(`${preguntas.length} preguntas agregadas en lote al quiz ${idQuiz}`)
        }
        return resultado
    }

    async eliminarPregunta(idPregunta) {
        if (!idPregunta) {
            return { estado: 'error', resultado: 'El ID de la pregunta es requerido' }
        }
        return await this.adaptadorBDSalida.eliminarPregunta(idPregunta)
    }
}