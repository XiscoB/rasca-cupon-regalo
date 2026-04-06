# Rasca Cupón (Web)

Proyecto web ligero en vanilla JavaScript para revelar un cupón PNG con un efecto de rascado compatible con móvil y escritorio.

## Qué hace

- Carga `cupon.png` como contenido base.
- Dibuja encima una capa tipo rasca en `<canvas>`.
- Permite rascar con pointer events (móvil y ratón).
- El borrado usa `globalCompositeOperation = 'destination-out'`.
- Limita el rascado a una zona concreta del cupón.
- Muestra un mensaje de feedback cuando se descubre más del 50% de la zona.

## Estructura

- `index.html`
- `style.css`
- `script.js`
- `cupon.png` (asset existente, no incluido aquí)

## Uso local

1. Asegura que `cupon.png` está en la raíz del proyecto.
2. Abre `index.html` en el navegador.
3. Rasca sobre la franja gris para revelar el mensaje del cupón.

## Subir a GitHub

1. Crea un repositorio nuevo en GitHub.
2. Sube estos archivos a la rama `main`:
   - `index.html`
   - `style.css`
   - `script.js`
   - `README.md`
   - `cupon.png`

Ejemplo rápido con Git:

```bash
git init
git add .
git commit -m "feat: scratch coupon web"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git push -u origin main
```

## Activar GitHub Pages

1. En GitHub, abre tu repositorio.
2. Ve a **Settings** > **Pages**.
3. En **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` y carpeta `/ (root)`
4. Guarda y espera unos segundos.
5. GitHub mostrará la URL pública de tu página.

## Cambiar la imagen del cupón

- Sustituye el archivo `cupon.png` por otra imagen PNG con el mismo nombre en la raíz.
- Si quieres otro nombre, cambia `src="cupon.png"` en `index.html`.

## Ajustar zona y pincel de rascado

En `script.js`, modifica:

```js
const config = {
  brushRadius: 20,
  unlockThresholdPercent: 50,
  checkRevealIntervalMs: 300,
  sampleStepPx: 4,
};

const scratchArea = {
  x: 150,
  y: 150,
  width: 500,
  height: 120,
};
```

- `scratchArea`: zona base en coordenadas de la imagen original.
- `brushRadius`: radio del pincel en px (recomendado: 18-28).
- `unlockThresholdPercent`: porcentaje de la zona rascada para mostrar el mensaje.
- `sampleStepPx`: precisión del cálculo del área borrada (más bajo = más preciso, más costo).

## Notas técnicas

- Mobile-first y preparado para pantallas táctiles.
- Soporte de `devicePixelRatio` para evitar borrosidad.
- La zona de rascado se escala en responsive según `naturalWidth`/`naturalHeight`.
- Usa `Pointer Events` para interacción táctil y ratón.
- No usa librerías externas.
