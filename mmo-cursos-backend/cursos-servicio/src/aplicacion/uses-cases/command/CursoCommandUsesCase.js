import Curso from '../../../dominio/entidades/Curso.js'

const TRANSICIONES = {
    BORRADOR: ['EN_REVISION'],
    EN_REVISION: ['PUBLICADO', 'BORRADOR'],
    PUBLICADO: ['BORRADOR'],
    INACTIVO: ['BORRADOR'],
}

export default class CursoCommandUsesCase {
    constructor(adaptadorBDSalida) {
        this.adaptadorBDSalida = adaptadorBDSalida
    }

    async crear(dtoCurso, idInstructor) {
        const curso = new Curso(
            null,
            dtoCurso.getTitulo(),
            dtoCurso.getDescripcion(),
            dtoCurso.getNivel(),
            'BORRADOR',
            dtoCurso.getIdCategoria(),
            idInstructor,
            0
        )
        const resultado = await this.adaptadorBDSalida.guardar(curso)
        console.log('Curso creado en caso de uso')
        return resultado
    }

    async editar(dtoCurso, datosProvistos = {}) {
        if (!dtoCurso.getId()) {
            return { estado: 'error', resultado: 'El ID es requerido para actualizar' }
        }
        const curso = new Curso(
            dtoCurso.getId(), dtoCurso.getTitulo(), dtoCurso.getDescripcion(),
            dtoCurso.getNivel(), dtoCurso.getEstado(), dtoCurso.getIdCategoria(),
            dtoCurso.getIdInstructor(), dtoCurso.getDuracionTotalMinutos()
        )
        const resultado = await this.adaptadorBDSalida.editar(curso, datosProvistos)
        console.log('Curso actualizado en caso de uso')
        return resultado
    }

    async eliminar(dtoCurso) {
        if (!dtoCurso.getId()) {
            return { estado: 'error', resultado: 'El ID es requerido para eliminar' }
        }
        return await this.adaptadorBDSalida.eliminar(dtoCurso)
    }

    async publicar(id) {
        return await this.adaptadorBDSalida.cambiarEstado(id, 'PUBLICADO')
    }

    async despublicar(id) {
        return await this.adaptadorBDSalida.cambiarEstado(id, 'BORRADOR')
    }

    async cambiarEstado(id, estadoNuevo) {
        if (!id) {
            return { estado: 'error', resultado: 'El ID es requerido' }
        }
        const cursoResp = await this.adaptadorBDSalida.obtenerEstado(id)
        if (cursoResp.estado === 'error' || !cursoResp.resultado) {
            return { estado: 'error', resultado: 'Curso no encontrado' }
        }
        const estadoActual = cursoResp.resultado
        const permitidos = TRANSICIONES[estadoActual] || []
        if (!permitidos.includes(estadoNuevo)) {
            return {
                estado: 'error',
                resultado: `Transición no válida: de ${estadoActual} a ${estadoNuevo}. Permitidas: ${permitidos.join(', ') || 'ninguna'}`
            }
        }
        return await this.adaptadorBDSalida.cambiarEstado(id, estadoNuevo)
    }
}