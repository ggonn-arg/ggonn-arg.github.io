# Gonzalo Morales · Portfolio

Portfolio bilingüe de Gonzalo Morales, desarrollador y estudiante de Tecnicatura en Desarrollo de Software, con interés en ciberseguridad. Gonix es su alias y el proyecto de código abierto presentado en el caso de estudio. La versión candidata conserva la dirección artística Señal + Cámara óptica de la V3. El código y los medios optimizados del portfolio se pueden compilar desde este repositorio.

## Desarrollo local

Usá Node.js 22.12 o posterior dentro de una rama LTS compatible con Vite 8. El proyecto se verificó con Node.js 24.

```sh
npm ci
npm run dev
```

```sh
npm run lint
npm run build
npm run check:pages
npm run preview -- --host 127.0.0.1
npm audit
```

El build ejecuta TypeScript y genera HTML físico para `/`, `/es/`, `/projects/gonix/` y `/es/projects/gonix/`. React hidrata ese contenido. El selector de idioma abre la ruta equivalente y conserva el ancla de la portada. El inglés es el idioma predeterminado. Las rutas inexistentes muestran el `404.html` bilingüe con estado HTTP 404 en el servidor de vista previa.

## Movimiento y sonido

- **Automático** sigue `prefers-reduced-motion` y reacciona a sus cambios. **Experiencia completa** activa la versión cinematográfica incluso si el sistema pide reducir movimiento. **Movimiento reducido** conserva una versión estática del emblema y desactiva la introducción, el seguimiento del puntero y las animaciones intensas. La elección persiste en el navegador.
- **Reproducir introducción** está junto a las preferencias de movimiento. Desde el caso de estudio lleva a la portada del mismo idioma y reproduce la secuencia. Se puede omitir con el botón o con Escape. El modo reducido desactiva esta opción.
- El emblema extruye la geometría del SVG oficial. Three.js se carga por separado, detiene el render fuera de pantalla y en pestañas ocultas, y libera la geometría, materiales y contexto al desmontar la escena. Si WebGL falla, aparece la alternativa estática. El modo Automático también tiene en cuenta el ahorro de datos para cargar la escena.
- GSAP, ScrollTrigger y Lenis coordinan el desplazamiento y el movimiento de proyectos. El caso de estudio usa capítulos horizontales en escritorio y verticales en pantallas chicas o con movimiento reducido. Si el navegador omite la transición compartida al ir desde la portada al caso, el modo completo muestra una entrada animada de la captura.
- El sonido está apagado al entrar. El control de auriculares habilita una señal breve de Web Audio tras una interacción. La preferencia queda guardada.

## Contenido y futuros proyectos

- Editá `profile` y `messages` en `src/content.ts` para actualizar el perfil y su texto en ambos idiomas. Completá los campos opcionales de educación o verificación de buscadores únicamente con datos autorizados.
- Para incorporar el currículum cuando esté listo, guardá el PDF en `public/` y asigná su ruta local, por ejemplo `/resume.pdf`, a `profile.resume`. El enlace aparece al completar el campo. Las redes adicionales se configuran en `profile.socials` con URLs HTTPS confirmadas.
- Agregá un elemento a `projects` con un slug único, portada, sitio, repositorio y descripción de cada capítulo en los dos idiomas. El índice, las páginas estáticas, los metadatos y el sitemap se generan a partir de la lista.
- Guardá los medios web en `public/media/`. Indicá URL, dimensiones, descripción en cada idioma y un `srcSet` cuando haya distintas resoluciones. `cover` define la portada, `teaser` la segunda imagen en Selected Work, `media` la galería y `chapters[].image` los recursos de los capítulos. Usá `artwork: false` para una portada fotográfica o captura.
- `preview.image` configura la vista flotante del proyecto. Para una animación real, agregá un WebM o MP4 local y silencioso en `preview.video`, conservando `preview.image` como portada. La reproducción se inicia al mostrar la vista flotante y se pausa al salir, al ocultar la pestaña o al desmontar los efectos. La alternativa de teclado, tacto y movimiento reducido usa la imagen.
- En Gonix se usan la captura de su web oficial y 15 imágenes de la CLI v1.1.0. Para regenerar las capturas de la CLI, usá la copia local de los originales en `resources/gonix/` con `node scripts/prepare-gonix.mjs`. El build usa las copias WebP ya incluidas en `public/media/gonix/`. El paso opcional `node scripts/smoke.mjs "RUTA_A_CHROME" --capture-gonix` vuelve a capturar la web y genera sus dos resoluciones. Al agregar recursos, revisá los píxeles y los metadatos antes de copiarlos a `public/`.
- En la galería, usá los botones, las miniaturas o las flechas del teclado dentro del visor. Escape cierra el visor y devuelve el foco a la captura abierta. El zoom amplía los píxeles de la imagen original.

## Estadísticas de GitHub

Al acercarse a la sección se consultan los endpoints públicos del perfil, repositorio y último release estable. El sitio muestra repositorios públicos del perfil, estrellas y forks de Gonix, y la versión cuando GitHub la devuelve. La cifra de descargas corresponde únicamente al `download_count` del archivo publicado `gonix.zip` de esa versión. El contador se omite si GitHub no devuelve un único archivo canónico válido. La fecha acompaña los datos guardados en caché durante seis horas. Si la API falla o se agota su límite, la interfaz ofrece un mensaje y los enlaces al repositorio.

## Verificación local

Con el build generado, pasá la ruta de Chrome o Chromium al script. Usa un perfil temporal y registra errores de JavaScript, fallos de recursos y errores de CSP.

```sh
node scripts/smoke.mjs "RUTA_A_CHROME" --screenshots
node scripts/smoke.mjs "RUTA_A_CHROME" --runtime
node scripts/check-release.mjs http://127.0.0.1:4173
```

`--runtime` revisa el visor en cinco tamaños, el árbol de accesibilidad de Chromium, el progreso, Web Audio y la liberación de WebGL. El chequeo estático usa la URL de `npm run preview` y verifica enlaces locales, SEO, 404, imágenes sociales y los archivos de `dist/`.

Las capturas y los informes de entrega se guardan en `artifacts/final/`. Para grabar los recorridos, definí `PORTFOLIO_FFMPEG` con la ruta de un FFmpeg con `libvpx-vp9`. La variante `--social` genera los PNG de redes sociales e iconos después de compilar. Volvé a ejecutar el build después de generarlos para incorporarlos a `dist/`.

## Publicación manual en GitHub Pages

El workflow se activa manualmente y publica únicamente `dist/`. El build copia los archivos raíz `ads.txt` y `privacy.html` byte por byte al artefacto. `npm run check:pages` comprueba ambas copias, las rutas estáticas y que `/gonix/` siga reservado al sitio independiente.

1. Cuando decidas publicar, elegí **GitHub Actions** en **Settings → Pages → Build and deployment → Source** del repositorio `ggonn-arg.github.io`. Si el repositorio publica desde una rama, cambiá la fuente antes de integrar el cambio en esa rama. [Configuración de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
2. Después de revisar el build y los cambios locales, guardá la integración en la rama de publicación.

   ```sh
   git switch portfolio-release
   git add -A
   git diff --cached --check
   git diff --cached --stat
   git commit -m "Integrate approved portfolio"
   git push -u origin portfolio-release
   ```

3. Abrí un [pull request de `portfolio-release` hacia `main`](https://github.com/ggonn-arg/ggonn-arg.github.io/compare/main...portfolio-release?expand=1) y completá la integración en GitHub cuando apruebes el cambio. El workflow tiene que estar en la rama predeterminada antes de poder iniciarlo. [Ejecución manual de un workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)
4. En **Actions → Publish portfolio → Run workflow**, elegí `main`. Si usás GitHub CLI, el comando equivalente es `gh workflow run pages.yml --repo ggonn-arg/ggonn-arg.github.io --ref main`.
5. Después de publicar, verificá las rutas EN y ES, `/privacy.html`, `/ads.txt`, el 404, el sitemap y [el sitio independiente de Gonix](https://ggonn-arg.github.io/gonix/).

El build inserta una CSP de documento en las páginas del portfolio.  Permite los recursos propios y conexiones a la API pública de GitHub. `style-src 'unsafe-inline'` permite los estilos que escriben GSAP y los controles del visor. Los scripts ejecutables provienen del mismo origen. GitHub Pages sirve el artefacto estático y la política viaja en una etiqueta meta. La protección contra incrustación mediante `frame-ancestors` requiere un encabezado HTTP. [CSP en MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors)

## Recursos y licencias

- Barlow Condensed, Space Grotesk e IBM Plex Mono se sirven localmente, con sus licencias SIL Open Font License en `public/fonts/`.
- La firma, el favicon SVG y las imágenes del emblema se generan con `node scripts/optical-art.mjs`. El diseño del emblema parte del [SVG oficial de Gonix](https://github.com/ggonn-arg/gonix/blob/main/docs/favicon.svg), distribuido con [licencia MIT](https://github.com/ggonn-arg/gonix/blob/main/LICENSE).
- La disolución toma como referencia la [técnica de Codrops](https://tympanus.net/codrops/2025/02/17/implementing-a-dissolve-effect-with-shaders-and-particles-in-three-js/) y las [partículas de Maxime Heckel](https://blog.maximeheckel.com/posts/the-magical-world-of-particles-with-react-three-fiber-and-shaders/). La vista flotante adapta el [seguimiento de Olivier Larose](https://blog.olivierlarose.com/tutorials/project-gallery-mouse-hover).
