# MOOC - MMO — Reglas de Arquitectura, Diseño y Gobernanza

Plataforma web de cursos gratuitos en línea del **Movimiento de Mujeres de El Oro (MOOC - MMO)** — Machala, Ecuador.
Stack actual: **Angular 21 (standalone, signals, OnPush)** + **Express 5 + TypeScript (strict) + Zod** + **PostgreSQL 17 / Supabase**.

## Protocolo obligatorio del Segundo Cerebro (Obsidian)

La bóveda `C:\Users\ASUS VIVOBOOK\Documents\Programación\MMO\Segundo_Cerebro_MMO\` es la memoria compartida entre **Antigravity** (arquitecto/auditor) y **Claude** (implementación).

**Al iniciar cada sesión, antes de tocar código, leer:**
1. `Segundo_Cerebro_MMO/00_HOME_MOC.md`
2. `Segundo_Cerebro_MMO/01_Arquitectura_y_ADRs/ADR-001_Sistema_Diseno_MOOC_MMO.md`
3. `Segundo_Cerebro_MMO/01_Arquitectura_y_ADRs/ADR-006_Clean_Code_Anti_Bloat_y_Uso_de_Skills.md`
4. La bitácora más reciente en `Segundo_Cerebro_MMO/05_Bitacora_Sesiones/`

**Al terminar cualquier tarea, actualizar:**
- La bitácora del día (`05_Bitacora_Sesiones/AAAA-MM-DD_Sesion_NN_Tema.md`).
- `04_Modulos_del_Sistema/00_Mapa_Modulos.md` si cambia el estado de un módulo.
- `06_Backlog_e_Ideas/Backlog_General_MMO.md` (marcar lo completado y añadir hallazgos).
- `00_HOME_MOC.md` si cambia el estado de fase.
- Un ADR nuevo en `01_Arquitectura_y_ADRs/` por cada decisión arquitectónica relevante.

Formato: Markdown de Obsidian con frontmatter YAML (`tags`, `fecha`, `estado`, `relacionado`), enlaces `[[Nombre_Nota]]` y callouts `> [!info]` / `> [!warning]`. **Prohibido guardar contraseñas, claves, tokens o datos personales reales en las notas.**

## Reglas Estrictas de Clean Code, Anti-Bloat y Skills (ADR-006)

1. **Cero Código Inflado (Anti-Bloat):** Ningún cambio visual o refactorización puede añadir lógica redundante con funciones nativas del navegador ni duplicar marcado.
2. **Prohibido Hardcodear Tokens:** Todos los colores, bordes, sombras y tipografías deben salir de los tokens semánticos en `frontend/src/styles.scss` (`--acento`, `--acento-hover`, `--marigold`, `--suelo`, `--superficie`, `--borde`, `--tinta`, `--cabecera-oscura`, `--fuente`, `--fuente-display`). Prohibido escribir colores HEX arbitrarios en vistas o componentes.
3. **Reutilización y Composición:** Usar siempre `app-logo`, `app-portada-curso`, `app-modal`, `app-buscador-curso`, `app-tarjeta-curso` y clases globales de `styles.scss`.
4. **Activación Obligatoria de Skills:**
   - **Diseño (`.pen`):** MCP de Pencil (`pencil`) sobre `C:\Users\ASUS VIVOBOOK\Documents\Programación\MMO\Diseno\MMO Design Pencil.FINAL_AUDITED.pen`. Nunca editar `.pen` a mano.
   - **Frontend / UI:** `apple-design`, `design-taste-frontend`, `ui-ux-pro-max`, `web-design-guidelines` y `engineering:code-review`.
   - **Backend:** `nodejs-backend-patterns`, `engineering:architecture` y `engineering:tech-debt`.
   - **Base de Datos:** `postgresql-table-design`, `supabase-postgres-best-practices` y `supabase`.
   - **Verificación visual:** MCP de Playwright (`playwright`) en escritorio (`1280×800`) y móvil (`390×844`) con 0 errores de consola y 0 scroll horizontal.
5. **Presupuesto de Complejidad:** Mantener vistas limpias (< ~200 líneas de lógica cuando sea viable) y validar siempre `ng build` (0 warnings), `ng test --watch=false` y `npm test` en backend.

## Sistema de Diseño Oficial MOOC - MMO (ADR-001)

- **Marca:** `MOOC - MMO` (*Movimiento de Mujeres de El Oro*). Logo SVG oficial en `frontend/public/img/logo-mmo.svg` y `logo-mmo-claro.svg` (`app-logo`).
- **Paleta:** `violet-700` (`#55307E`), `violet-600` (`#80498F`), `violet-300` (`#AD98C4`), `violet-200` (`#D5B8DC`), `violet-050` (`#F4F0F7`), `violet-025` (`#E4DEEA`), `plum-900` (`#250935`), `marigold-500` (`#ED932C`), `gray-500` (`#6E6E6E`), `green-700` (`#2F6B4A`), `red-700` (`#B3261E`).
- **Regla del 5 % (Marigold):** `#ED932C` solo para el CTA de conversión principal por pantalla (*Inscribirme*, *Continuar*, *Nuevo curso*, *Enviar a revisión*) y estrellas; **nunca texto blanco sobre marigold — siempre `plum-900` `#250935`**.
- **Tipografía:** `Source Serif 4` para títulos principales / display y `Inter` para interfaz y cuerpo.
- **Encoding Windows:** Prohibido `Get-Content` / `Set-Content` sin `-Encoding UTF8` para no corromper tildes ni introducir BOM.
