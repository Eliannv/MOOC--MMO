import ffmpeg from 'fluent-ffmpeg'

const DURACION_MIN_SEGUNDOS = 180
const DURACION_MAX_SEGUNDOS = 240

export default class SubirVideoCommandUsesCase {
    constructor(adaptadorCommandSalida, adaptadorQuerySalida, almacenamiento) {
        this.adaptadorCommandSalida = adaptadorCommandSalida
        this.adaptadorQuerySalida = adaptadorQuerySalida
        this.almacenamiento = almacenamiento
    }

    async ejecutar(idItem) {
        const videoResp = await this.adaptadorQuerySalida.obtenerPorItem(idItem)
        if (videoResp.estado === 'error' || !videoResp.resultado) {
            return { estado: 'error', resultado: 'Video no encontrado para este ítem de contenido' }
        }

        const video = videoResp.resultado
        if (!video.storage_key) {
            return { estado: 'error', resultado: 'El video aún no fue subido. Solicita la URL de subida primero.' }
        }

        const urlInterna = await this.almacenamiento.generarUrlDescargaInterna(video.storage_key, 600)
        if (urlInterna.estado === 'error') return urlInterna

        let duracionSegundos
        try {
            duracionSegundos = await this._obtenerDuracion(urlInterna.urlDescarga)
        } catch (error) {
            await this.adaptadorCommandSalida.confirmarVideo(idItem, null, 'FALLIDO')
            return {
                estado: 'error',
                resultado: `No se pudo leer el video subido: ${error.message}. Asegúrate de subir un archivo MP4 válido.`
            }
        }

        const duracionEntera = Math.round(duracionSegundos)
        if (duracionEntera < DURACION_MIN_SEGUNDOS || duracionEntera > DURACION_MAX_SEGUNDOS) {
            await this.adaptadorCommandSalida.confirmarVideo(idItem, duracionEntera, 'FALLIDO')
            return {
                estado: 'error',
                resultado: `Duración inválida: ${duracionEntera}s. El video debe durar entre ${DURACION_MIN_SEGUNDOS}s y ${DURACION_MAX_SEGUNDOS}s.`,
                duracion_segundos: duracionEntera
            }
        }

        await this.adaptadorCommandSalida.confirmarVideo(idItem, duracionEntera, 'LISTO')
        return {
            estado: 'ok',
            duracion_segundos: duracionEntera,
            estado_procesamiento: 'LISTO',
            mensaje: 'Video validado y listo'
        }
    }

    _obtenerDuracion(url) {
        return new Promise((resolve, reject) => {
            ffmpeg.ffprobe(url, (err, metadata) => {
                if (err) return reject(err)
                const duracion = metadata.format.duration
                if (!duracion || isNaN(duracion)) {
                    return reject(new Error('No se pudo determinar la duración del archivo'))
                }
                resolve(parseFloat(duracion))
            })
        })
    }
}
