import { useCursos } from '../../../application/hooks/useCursos'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent } from '../../componentes/ui/Card'
import { Button } from '../../componentes/ui/Button'
import { Badge } from '../../componentes/ui/Badge'

export default function PaginaInstructorCursos() {
  const { data: cursos, isLoading } = useCursos()
  const navigate = useNavigate()

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-brand-dark">Mis cursos</h1>
        <Button variant="primary" onClick={() => navigate('/instructor/cursos/crear')}>
          + Nuevo curso
        </Button>
      </div>

      {isLoading ? (
        <p className="text-neutral-text">Cargando...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cursos?.map((curso) => (
            <Card key={curso.id}>
              <CardContent>
                <div className="flex items-start justify-between mb-2">
                  <h2 className="font-semibold text-brand-dark text-sm">{curso.titulo}</h2>
                  <Badge variant={curso.estado === 'PUBLICADO' ? 'secondary' : 'lavender'}>{curso.estado}</Badge>
                </div>
                <p className="text-neutral-text text-xs mb-3 line-clamp-2">{curso.descripcion || 'Sin descripción'}</p>
                <button
                  onClick={() => navigate(`/instructor/cursos/${curso.id}/editar`)}
                  className="text-primary text-xs font-medium hover:underline"
                >
                  Editar estructura →
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
