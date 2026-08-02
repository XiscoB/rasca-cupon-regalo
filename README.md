# Rasca Cupón (Web)

Proyecto web en JavaScript vanilla para cupones tipo rasca con soporte móvil/escritorio.

Ahora incluye dos modos de experiencia:

- `simple`: comportamiento clásico con mensaje de sorpresa.
- `link`: primero muestra un mensaje de progreso y, al completar el rascado, desbloquea un enlace.

## Estructura del proyecto

El repositorio tiene una variante en raíz y variantes por carpeta:

- `index.html`
- `style.css`
- `script.js`
- `coupon.config.js`
- `coupon.config.json` (opcional)
- `cupon.png`
- `diana/`, `gogo/`, `gogobday26/`, `maica/`, `tris/` con la misma estructura.

## Qué hace

- Carga `cupon.png` como base del cupón.
- Dibuja una capa rascable en `<canvas>`.
- Permite rascar con `Pointer Events` (touch + ratón).
- Borra con `globalCompositeOperation = "destination-out"`.
- Escala el área de rascado según `naturalWidth`/`naturalHeight` de la imagen.
- Muestra feedback dinámico debajo del cupón (sin bloquear interacción).

## Modos de cupón

### Modo `simple`

- Al superar `revealThresholdPercent`, muestra el mensaje de sorpresa.

### Modo `link`

- Al superar `revealThresholdPercent`, muestra: `Sigue rascando para conseguir tu enlace`.
- Al superar `completeThresholdPercent`, muestra el enlace final.

## Configuración por carpeta

Cada carpeta puede tener su propia configuración.

### 1) `coupon.config.js` (recomendado para uso local)

Define `window.COUPON_CONFIG`:

```js
window.COUPON_CONFIG = {
  mode: "link",
  linkUrl: "https://duckduckgo.com",
  linkText: "Abrir enlace",
  openInNewTab: false,
  revealThresholdPercent: 50,
  completeThresholdPercent: 98,
  progressMessage: "Sigue rascando para conseguir tu enlace",
};
```

### 2) `coupon.config.json` (opcional, útil en entorno servido)

```json
{
  "mode": "simple",
  "revealThresholdPercent": 50,
  "completeThresholdPercent": 98
}
```

### Prioridad de carga

- En `file://` (abriendo HTML directo): usa `coupon.config.js`.
- En `http/https`: intenta `coupon.config.json`; si falla, usa `coupon.config.js`.
- Si no hay configuración válida: usa defaults de modo `simple`.

## Parámetros disponibles

Estos campos se pueden definir en config:

- `mode`: `"simple"` o `"link"`.
- `brushRadius`: radio del pincel (actual por defecto: `40`).
- `revealThresholdPercent`: umbral de primer mensaje.
- `completeThresholdPercent`: umbral para enlace final (modo `link`).
- `checkRevealIntervalMs`: intervalo de comprobación.
- `feedbackVisibleMs`: duración del mensaje en modo `simple`.
- `sampleStepPx`: paso de muestreo para cálculo de área borrada.
- `simpleMessage`: texto del modo simple.
- `progressMessage`: texto intermedio del modo link.
- `linkText`: texto del enlace final.
- `linkUrl`: URL de destino (se normaliza con `https://` si no tiene esquema).
- `openInNewTab`: abrir enlace en nueva pestaña (`true`/`false`).

## Uso local rápido

1. Entra a la carpeta del cupón que quieras (`diana/`, `gogo/`, etc.).
2. Ajusta `coupon.config.js` de esa carpeta.
3. Abre su `index.html` en el navegador.
4. Rasca el cupón y verifica el flujo.

## Notas de estilo e interacción

- El bloque de feedback se muestra debajo del cupón para no interferir con el rascado.
- El enlace desbloqueado es clicable cuando aparece.
- El área rascable por defecto cubre toda la imagen (`scratchArea` completo).

## Publicación

Puedes publicar en GitHub Pages como sitio estático.

1. Sube los archivos al repo (`main`).
2. Ve a **Settings > Pages**.
3. Selecciona **Deploy from a branch** y carpeta raíz.
