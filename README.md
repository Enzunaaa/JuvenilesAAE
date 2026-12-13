# ESTUDIANTES JUVENILES — Portal web

Portal inicial para las divisiones juveniles de la Asociación Atlética Estudiantes de Río Cuarto.

## Archivos

- `index.html`: estructura completa de la web.
- `styles.css`: diseño adaptable, paleta celeste/negro/blanco.
- `app.js`: filtros y carga de categorías, fixture, resultados y entrenamientos.
- `config.js`: URL de Apps Script y enlaces/WhatsApp pendientes.
- `Code.gs`: backend de Google Apps Script.
- `assets/escudo-estudiantes.png`: escudo oficial con fondo transparente.

## 1. Publicar en GitHub Pages

1. Usar el repositorio `Enzunaaa/JuvenilesAAE`.
2. Subir todos los archivos y la carpeta `assets` manteniendo la estructura.
3. Ir a **Settings → Pages**.
4. En **Build and deployment**, seleccionar **Deploy from a branch**.
5. Elegir `main` y `/ (root)`, guardar.
6. Esperar la publicación y abrir la URL que informa GitHub Pages.

## 2. Crear la base de datos en Google Sheets

1. Crear una planilla nueva en Google Sheets.
2. Abrir **Extensiones → Apps Script**.
3. Pegar el contenido de `Code.gs` en el archivo `Code.gs`.
4. Guardar.
5. Ejecutar la función `setupPortal` desde el editor.
6. Autorizar los permisos solicitados.
7. Volver a la planilla: se crearán las hojas y encabezados iniciales.

La hoja `CATEGORIAS` se carga inicialmente con Femenino (Primera, Sub 15 y Sub 13) y AFA (Cuarta a Novena). Agregá las categorías de Cancha Chica y Cancha Grande cuando el club confirme sus divisiones.

## 3. Publicar el servicio de Apps Script

1. En Apps Script, seleccionar **Implementar → Nueva implementación**.
2. Tipo: **Aplicación web**.
3. Ejecutar como: **Yo**.
4. Quién tiene acceso: **Cualquier persona**.
5. Implementar y autorizar si lo solicita.
6. Copiar la URL terminada en `/exec`.

El endpoint es de solo lectura y devuelve únicamente filas marcadas `SI` en la columna `PUBLICAR` de las hojas públicas.

## 4. Conectar la web con la planilla

Abrir `config.js` y pegar la URL de Apps Script:

```js
API_URL: "https://script.google.com/macros/s/ID_DE_IMPLEMENTACION/exec",
```

Guardar y volver a subir `config.js` al repositorio. La web leerá los datos de la planilla automáticamente.

## 5. Cómo cargar información

### CATEGORIAS
Columnas: `AREA | CATEGORIA | DESCRIPCION | ORDEN | PUBLICAR`

Ejemplos de áreas válidas: `Femenino`, `Cancha Chica`, `Cancha Grande`, `AFA`.

### FIXTURE
Columnas: `FECHA | DIA | AREA | CATEGORIA | LOCAL | VISITANTE | HORARIO | CANCHA | ESTADO | PUBLICAR`

Para que aparezca como próximo partido, completar `PUBLICAR` con `SI` y usar un estado distinto de `Finalizado` o `Suspendido`.

### RESULTADOS
Columnas: `FECHA | AREA | CATEGORIA | LOCAL | GOLES_LOCAL | GOLES_VISITANTE | VISITANTE | COMPETENCIA | PUBLICAR`

### ENTRENAMIENTOS
Columnas: `AREA | CATEGORIA | DIAS | HORARIOS | LUGAR | RESPONSABLE | PUBLICAR`

En todas las hojas, usar `SI` en `PUBLICAR` para mostrar el registro en el portal. Usar `NO` para ocultarlo.

## 6. Enlaces y WhatsApp pendientes

En `config.js` completar cuando estén disponibles:
- `DRIVE_GALLERY_URL`: enlace del álbum/carpeta de Drive.
- `PHOTO_WHATSAPP`: número de WhatsApp de la fotógrafa, con código de país y área, solo números.
- `COORDINATOR_WHATSAPP`: número del coordinador deportivo, con código de país y área, solo números.

Los botones de pruebas y galería quedarán preparados hasta que se completen esos datos.

## 7. Fotografías reales

No se incluyen imágenes generadas por IA ni fotografías de bancos de imágenes. Para agregar fotografías reales:
- Subirlas a un alojamiento o carpeta compartida del club.
- Usar enlaces públicos/directos que permitan visualizarlas.
- Mantener permisos de Drive adecuados para que las familias puedan acceder.
- Verificar las autorizaciones correspondientes antes de publicar imágenes de menores.

El carrusel y los módulos de noticias/fotos se pueden ampliar en la siguiente etapa para leer las imágenes directamente desde la hoja `NOTICIAS` y `GALERIA`.

## Importante: privacidad

No cargar DNI, domicilio, teléfonos personales, datos médicos ni información sensible de jugadores. La web es pública. Publicar nombres y fotografías de menores únicamente con las autorizaciones correspondientes.

## Nota sobre el alcance de esta primera entrega

Esta versión deja implementada la estructura visual y la conexión inicial de lectura de categorías, fixture, resultados y entrenamientos. Las fichas completas de jugadores, planteles, noticias dinámicas, carrusel administrable y galerías por fecha quedan previstas en la base y se pueden incorporar en la siguiente iteración. No se incluye un panel de administración web: las actualizaciones se realizan directamente desde Google Sheets.


## 8. Revisión técnica del repositorio
- El sitio utiliza rutas relativas para CSS, JavaScript y el escudo, por lo que puede publicarse desde GitHub Pages en la raíz del repositorio.
- El servicio de Apps Script es opcional mientras `API_URL` esté vacío; se muestran las categorías iniciales de demostración.
- Los resultados, fixture y entrenamientos solo se muestran si la fila tiene `PUBLICAR=SI`.
- Los botones de Drive y WhatsApp permanecen desactivados hasta que se completen sus datos en `config.js`.


## 9. Seguridad, rendimiento y concurrencia

### Situación actual
- El portal es un sitio estático: los visitantes no inician sesión ni envían datos al servidor.
- El endpoint actual de Apps Script es público y de solo lectura. No debe transformarse en un endpoint de escritura sin autenticación, validación, protección antiabuso y controles de permisos.
- El backend ahora usa caché compartida de Apps Script durante 60 segundos. El navegador conserva la última respuesta durante 5 minutos para reducir solicitudes simultáneas.
- No publicar datos personales de menores. La información publicada es accesible por cualquier persona y puede ser copiada.

### Recomendación para alta concurrencia
Para una jornada con miles de familias entrando al mismo tiempo, conviene servir el contenido público desde una CDN y no consultar Google Sheets/Apps Script en cada visita. La arquitectura recomendada es:
1. Cloudflare Pages para alojar el sitio estático detrás de su CDN.
2. Cloudflare WAF y protección DDoS habilitados en el dominio.
3. Datos públicos publicados como JSON estático o cacheados en el edge; Sheets queda como herramienta interna de edición.
4. Apps Script reservado para tareas administrativas o generación/actualización de ese JSON, no como origen consultado por cada visitante.

GitHub Pages tiene límites de uso y puede aplicar rate limiting. Cloudflare Pages permite reglas de seguridad y una capa CDN; para usar WAF/rate limiting sobre un dominio propio hay que configurar el dominio y la zona en Cloudflare. La configuración de abajo es una base para Cloudflare Pages y no la aplica GitHub Pages.

### Cabeceras
El archivo `_headers` agrega cabeceras de seguridad para Cloudflare Pages. Si se mantiene GitHub Pages, estas cabeceras no se aplican automáticamente. No afirmar que el sitio está protegido por WAF/DDoS hasta completar la configuración del dominio y verificarla en producción.

### Checklist antes de abrir el portal
- Activar HTTPS y redirigir HTTP a HTTPS.
- Activar protección DDoS y reglas administradas del WAF en Cloudflare.
- Configurar rate limiting solo para endpoints dinámicos/formularios; no limitar agresivamente archivos estáticos.
- No poner claves API, contraseñas ni tokens en `config.js` o en archivos públicos del repositorio.
- Mantener Sheets restringida al equipo autorizado y publicar únicamente datos aprobados.
- Probar carga con una herramienta de pruebas controladas antes de anunciarlo a las familias.
- Revisar autorizaciones de imagen y publicación de nombres de menores.
