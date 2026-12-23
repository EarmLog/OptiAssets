# DESIGN.md — Material 3 Expressive / Modern Emulator UI

## 1. Filosofía y Lenguaje Visual
- **Sistema base:** Material Design 3 (Material You) optimizado para pantallas táctiles y bibliotecas multimedia/juegos.
- **Prioridad:** El contenido (portadas, carátulas, estado del juego) es el protagonista. La interfaz debe desaparecer alrededor del contenido.
- **Estética Dark-First:** Diseñado principalmente para modo oscuro con **superficies tonales** para indicar jerarquía/elevación.
- **Reglas estrictas (Anti-patrones):**
  - PROHIBIDO usar sombras pesadas (`drop-shadow` negros intensos) para separar tarjetas.
  - PROHIBIDO usar bordes gruesos o brillantes tipo "gamer neon/cyberpunk".
  - PROHIBIDO usar esquinas rectas (`0px–4px`) en botones, tarjetas, modales o inputs.
  - PROHIBIDO saturar las portadas con múltiples botones, textos largos o etiquetas flotantes.

---

## 2. Tokens de Color (Superficies Tonales)

### Dark Theme (Predeterminado)
- `--color-bg` (Fondo base): `#0D0F14`
- `--color-surface-low` (Secciones / fondos de lista): `#13161E`
- `--color-surface` (Tarjetas / contenedores estándar): `#191D28`
- `--color-surface-high` (Modales / Bottom Sheets / Diálogos): `#202533`
- `--color-surface-highest` (Inputs / Chips / Bottom Bar activa): `#272D3D`

### Acentos y Estados
- `--color-primary`: `#7CA2FF` (o `dynamicColorScheme` de Material You en Android 12+)
- `--color-on-primary`: `#0B1A3D`
- `--color-primary-container`: `#263B6B` (para el indicador pill de navegación y botones tonales)
- `--color-on-primary-container`: `#D8E2FF`
- `--color-secondary`: `#9AB0D8`
- `--color-success`: `#6DD58C` (estado compatible / optimizado)
- `--color-warning`: `#F2C94C` (estado jugable con fallos menores)
- `--color-danger`: `#F28B82` (error / no compatible / acciones destructivas)

### Texto y Divisores
- `--color-text-primary`: `#ECEFF4` (Alto contraste)
- `--color-text-secondary`: `#A0AAB8` (Subtítulos, metadatos, iconos inactivos)
- `--color-text-muted`: `#6E7887` (Etiquetas auxiliares, placeholders)
- `--color-outline-subtle`: `rgba(255, 255, 255, 0.07)` (Líneas divisorias internas dentro de listas agrupadas)

---

## 3. Tipografía
- **Familia:** `Google Sans`, `Inter`, `Roboto` o fuente del sistema sans-serif limpia.
- **Escala:**
  - **Screen Title (Large Top Bar):** `28px–32px`, weight `600–700`, letter-spacing `-0.02em`.
  - **Section Header:** `13px–14px`, weight `600`, color `--color-primary` (usado para encabezados de grupos en Ajustes).
  - **Card Title (Título de juego):** `13px–14px`, weight `500–600`, máximo 1 o 2 líneas con `ellipsis`.
  - **List Item Title:** `16px`, weight `500`, color `--color-text-primary`.
  - **List Item Subtitle / Meta:** `13px`, weight `400`, color `--color-text-secondary`.
  - **Badge / Chip:** `11px`, weight `600`, letter-spacing `0.02em`.

---

## 4. Geometría, Radios y Espaciado

### Border Radius
- **Tarjetas de juego / contenedores de ajustes:** `20px` (`20dp`)
- **Portadas / Thumbnails:** `16px` (`16dp`)
- **Bottom Sheets / Diálogos grandes:** `28px` (`28dp`) en esquinas superiores
- **Botones principales, FABs, Search Bars e indicadores de Nav Bar:** `9999px` (pill shape)
- **Chips / Badges pequeños:** `8px–12px`

### Espaciado (Grilla de 4px/4dp)
- **Padding horizontal de pantalla:** `16px` (`16dp`)
- **Espacio entre elementos de una cuadrícula (Grid Gap):** `12px` (`12dp`)
- **Espacio entre grupos de tarjetas (Secciones):** `20px–24px`
- **Padding interno de filas de ajustes:** `14px–16px` vertical, `16px` horizontal.
- **Altura mínima táctil (Touch Target):** `48px` (`48dp`) para cualquier elemento interactivo.

---

## 5. Arquitectura de Pantallas y Componentes

### A. Top App Bar
- Fondo transparente o igual a `--color-bg` (sin línea inferior rígida).
- Título alineado a la izquierda en grande (estilo *LargeTopAppBar* colapsable).
- Acciones a la derecha: máximo 2–3 iconos limpios (`40dp` touch target), por ejemplo: *Buscar*, *Filtrar/Vista*, *Añadir (+)*.

### B. Barra de Búsqueda (Search Bar)
- Forma de píldora (`9999px`), fondo `--color-surface-high`, altura `48px–52px`.
- Icono de lupa a la izquierda, texto placeholder atenuado y botón de limpiar a la derecha.

### C. Biblioteca / Cuadrícula de Juegos (Game Grid)
- **Columnas:**
  - Móvil portrait: `2` o `3` columnas (según preferencia).
  - Tablet / Landscape: `4` a `6` columnas adaptativas.
- **Diseño de cada ítem:**
  - Carátula en proporción vertical `2:3` o `3:4` con esquinas redondeadas `16px`.
  - Sin borde grueso (opcional: un borde interno sutil de `1px` en `rgba(255,255,255,0.06)` para portadas oscuras).
  - **Badge opcional:** Máximo 1 pequeño pill discreto en una esquina (ej. `USA`, `EUR`, `60 FPS`, o punto de color de compatibilidad) con fondo oscuro translúcido (`rgba(13, 15, 20, 0.78)`) + `backdrop-filter: blur(8px)`.
  - Título limpio debajo de la portada (centrado o alineado a la izquierda), nunca superpuesto en un cuadro feo sobre la imagen.

### D. Navegación Inferior (Bottom Navigation Bar)
- Altura: `72px–80px`, fondo `--color-surface-low` o `--color-surface`.
- Iconos minimalistas de estilo *Outlined* (inactivo) y *Filled* (activo).
- **Indicador activo obligatorio:** Cápsula horizontal (`width: 64px`, `height: 32px`, `border-radius: 9999px`) con fondo `--color-primary-container` detrás del icono activo.
- Etiqueta de texto corta (1 palabra: *Juegos*, *Rendimiento*, *Ajustes*) debajo del icono.

### E. Pantalla de Ajustes (Grouped Settings Cards)
- **No uses una lista infinita plana.** Agrupa las opciones por categoría dentro de tarjetas redondeadas (`--color-surface`, `border-radius: 20px`).
- Cada grupo lleva un pequeño encabezado superior (`13px`, weight `600`, color `--color-primary`) con padding izquierdo de `16px`.
- Dentro de cada tarjeta, separa los ítems con un divisor sutil (`--color-outline-subtle`) que tenga margen horizontal (`16px`).
- **Controles:**
  - **Switches (Interruptores):** Estilo M3 grueso (`52px x 32px`), con thumb más grande cuando está activo.
  - **Sliders:** Pista redondeada y thumb claro con indicador numérico (ej. `1.5x`, `60%`).
  - **Selectores:** Muestran el valor actual en `--color-text-secondary` y abren un **Bottom Sheet** o diálogo redondeado (`28px`).

### F. Botón Flotante (FAB)
- Ubicado abajo a la derecha sobre la barra de navegación.
- Forma de cuadrado redondeado (`border-radius: 16px`, `56px x 56px`) o píldora extendida (`border-radius: 16px–20px`).
- Fondo `--color-primary-container` con icono en `--color-on-primary-container`.

### G. Bottom Sheets y Menús Contextuales (Al pulsar un juego)
- Fondo `--color-surface-high`, esquinas superiores de `28px`.
- **Drag handle** centrado en la parte superior (`36px x 4px`, `border-radius: 99px`, opacidad `30%`).
- Cabecera con portada pequeña, título, ID/región y un botón principal pill **"Jugar / Iniciar"**.
- Debajo, lista limpia de acciones rápidas (*Ajustes del juego*, *Guardar estado*, *Crear acceso directo*, *Eliminar*).

---

## 6. Interacción, Estados y Movimiento
- **Feedback táctil:** Usar efecto *ripple* sutil (en Android/Web) o ligero escalado (`scale(0.97)`) al presionar tarjetas y botones.
- **Estados vacíos (Empty States):** Icono grande atenuado, título breve, 1 línea explicativa y un botón tonal pill (*"Añadir carpeta"*).
- **Transiciones:** Curvas suaves tipo `cubic-bezier(0.2, 0.0, 0, 1.0)` (curva estándar de Material 3), duración de `200ms–300ms`. Sin rebotes exagerados.

---

## 7. Checklist de Validación para el Agente (OpenCode)
Antes de dar por terminada una pantalla, verifica:
1. ¿Se usaron superficies tonales en lugar de sombras pesadas?
2. ¿Las tarjetas tienen radios de `20px` y los botones/indicadores son tipo pill?
3. ¿Los ajustes están agrupados en tarjetas con divisores sutiles y encabezados en color `--color-primary`?
4. ¿La barra inferior tiene el indicador de cápsula en el ítem activo?
5. ¿La pantalla se siente limpia, espaciosa y con al menos `16px` de padding lateral?
