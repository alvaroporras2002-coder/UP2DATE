# UP2DATE

UP2DATE organiza el cobro de mensualidades de academias. La demo permite elegir una suscripción de prueba, configurar la academia, emitir mensualidades, registrar pagos y preparar recordatorios. Funciona en español e inglés con Node.js 22 o posterior y sin dependencias de producción.

## Ejecutar

```sh
npm run build
npm start
```

Abre [http://localhost:4173](http://localhost:4173). Usa un correo `.test`, como `academia@example.test`, o el botón de Google demo. La identidad de Google es un perfil local fijo. El checkout permite un fallo recuperable y una confirmación. Ambos resultados son de prueba y el checkout no solicita información de pago.

El asistente guarda cada paso al continuar. En el último paso puedes iniciar sin alumnos, agregar un alumno o cargar ejemplos. La generación de mensualidades requiere una vista previa y confirmación. El modo demo guarda un conjunto de registros por perfil en el almacenamiento del navegador. Configuración permite retirar los ejemplos por separado, reiniciar el asistente o eliminar un perfil y sus registros.

Las cuotas registran importe, moneda, fecha y ámbito de emisión. La tarifa individual tiene prioridad sobre la habitual. Cambiar la cuota, moneda o vencimiento afecta las emisiones futuras. Un cambio de moneda mantiene los valores numéricos ya configurados para tarifas futuras. El panel muestra totales independientes para cada moneda cuando hay un historial mixto. En un plan inferior se conservan grupos, sedes, plantillas y asignaciones para cuando vuelvan a estar disponibles. Los alumnos previamente activos se conservan. El límite del nuevo plan impide altas o reactivaciones que lo excedan.

## Operación en la demo

- **Alumnos** importa la primera hoja de Excel (.xlsx) o CSV con una vista previa. Descarga la plantilla desde el importador. El nombre es obligatorio. Se detectan duplicados por nombre y teléfono normalizados, y se aplica el límite del plan.
- **Recordatorios** muestra las cuotas pendientes, con filtros por atraso y mes. Puedes guardar notas y marcar manualmente un envío. El saldo pendiente se usa al generar el mensaje.
- **Mensualidades** permite registrar abonos, aplicar descuentos y revertir el último pago. El CSV distingue el importe original, el descuento, el total cobrado y el saldo.
- **Explorar una academia de ejemplo** abre un panel de muestra en otra pestaña. El estado de esa prueba queda separado del de la demo habitual.

El alojamiento estático no incluye cuentas reales ni sincronización entre dispositivos. Antes de manejar datos reales, es necesario conectar la aplicación a un servicio de identidad y a una base de datos con permisos validados en el servidor para cada academia.

## Verificar

```sh
npm run check
npm install --no-save --package-lock=false playwright@1.57.0
npx playwright install chromium
npm run test:e2e
```

`check` compila, ejecuta las pruebas de lógica e inventario y comprueba los códigos HTTP, rutas, metadatos privados y archivos públicos. La suite Playwright usa Chromium y cubre escritorio de 1440 px y móvil de 390 px. Puede usar un Chromium del sistema con `UP2DATE_CHROMIUM` y una instalación externa de Playwright con `UP2DATE_PLAYWRIGHT_MODULE`. GitHub Actions ejecuta ambas suites.

### Inventario creativo

La portada y las páginas de funciones distribuyen 100 fotos contextuales. La portada usa 10 y cada página de alumnos, mensualidades, recordatorios, grupos y sedes usa 18. Para consultar los recursos del proyecto, descarga el [inventario JSON](http://localhost:4173/inventory.json) generado en la compilación. Contiene ID, tipo, archivo, sección y descripción de cada elemento.

| Tipo | Inventario | Integración |
| --- | --- | --- |
| Animaciones | 500 | 25 familias con cinco transiciones y cuatro intensidades. Las familias están conectadas a pantallas e interacciones. Se respeta la reducción de movimiento. |
| Sonidos | 100 | Síntesis Web Audio con combinaciones distintas de notas, timbre o cadencia. Algunas confirmaciones de la demo usan una selección de estos sonidos. Hay control persistente y el sonido arranca desactivado. |
| Fotografías | 200 | Escenas de referencia generadas con OpenAI. Hay miniaturas WebP locales, descripciones bilingües y procedencia en `public/photos.json`. Cien escenas ilustran la portada y las cinco páginas de funciones. La portada también usa cuatro fotografías destacadas. |

Las fotografías representan escenarios ficticios. El uso de las imágenes se rige por las condiciones de contenido de los [términos de OpenAI](https://openai.com/policies/terms-of-use/). La atribución y el enlace de procedencia también aparecen en los metadatos del inventario.

## GitHub Pages

En [Settings → Pages](https://github.com/alvaroporras2002-coder/UP2DATE/settings/pages), selecciona **GitHub Actions** como fuente. El workflow **Deploy UP2DATE to GitHub Pages** publica desde `main` cuando recibe cambios. También se puede ejecutar desde la pestaña **Actions**. GitHub proporciona la URL base durante la compilación para que las rutas y recursos funcionen bajo `/UP2DATE/`.

## Despliegue estático

El alojamiento debe servir `dist/`, resolver las rutas limpias buscando su `index.html` y servir `404.html` con estado 404 para rutas inexistentes. Hay configuración para Netlify en `netlify.toml` y cabeceras en `public/_headers`. El servidor local permite HTTP para pruebas.

1. Conecta el repositorio a Netlify u otro alojamiento estático compatible.
2. Añade el dominio, valida DNS y espera la activación del certificado TLS. Netlify redirige las solicitudes HTTP una vez aprovisionado HTTPS. En otro proveedor configura el redireccionamiento permanente en el borde y migra las reglas de `_headers`. Verifica que el dominio final redirija a la URL HTTPS prevista.
3. Exporta las variables públicas del alojamiento antes de compilar. Completa los datos del operador en las páginas legales antes del lanzamiento comercial.

| Variable | Uso |
| --- | --- |
| `UP2DATE_SITE_URL` | URL base HTTPS definitiva para enlaces canónicos y alternativos, etiquetas sociales y sitemap. Sin dominio, las páginas conservan `noindex` y el sitemap queda vacío. |
| `UP2DATE_GA_ID` | ID público de un flujo web GA4, por ejemplo `G-XXXXXXXXXX`. Solo se carga tras el consentimiento. |
| `UP2DATE_GA_DEBUG` | Con `true`, emite eventos locales de prueba con `up2date:analytics` y activa DebugView si hay un ID real. Déjala en `false` para producción. |
| `UP2DATE_SEARCH_VERIFICATION` | Token opcional de propiedad del tipo URL-prefix en Search Console. Para una propiedad de dominio, verifica mediante DNS. |

Al activar GA4, usa un flujo dedicado y deshabilita la medición mejorada y señales publicitarias en el flujo. Verifica en DebugView los eventos `cta_click`, `demo_registration`, `plan_select` y `demo_purchase`. La captura explícita envía solo el identificador de plan cuando aplica, la ruta sin parámetros y metadatos técnicos del proveedor. La versión de prueba comprueba el consentimiento y los eventos sin enviar peticiones a Google. La recopilación en producción queda pendiente del ID real y de la verificación del administrador.

UP2DATE se describe como un servicio exclusivamente en línea. Las [reglas de elegibilidad de Google Business Profile](https://support.google.com/business/answer/13763036?hl=en) exigen contacto presencial y excluyen los negocios exclusivamente en línea. Usa [Search Console](https://support.google.com/webmasters/answer/9008080?hl=en) para verificar la propiedad real y, después de compilar con el dominio definitivo, envía su `sitemap.xml`. Consulta también la documentación de [HTTPS en Netlify](https://docs.netlify.com/manage/domains/secure-domains-with-https/https-ssl/).

## Operación demo y activación comercial

| Área | Operativo en demo | Necesario para producción |
| --- | --- | --- |
| Identidad | Correo `.test`, Google demo, cierre de sesión y control de rutas local | Verificación de correo, OAuth de Google, sesiones con cookies seguras y autorización por academia validada en el servidor. |
| Datos | Almacenamiento aislado por perfil en el navegador, vistas por plan y recibos de prueba | Base de datos y controles de acceso por academia, copias de seguridad, retención y migraciones, límites y emisión idempotente validados en el servidor. |
| Cobro de suscripción | Checkout, fallo, cambio, renovación y cancelación simulados en USD | Procesador de suscripciones con checkout alojado, webhooks verificados e idempotentes, facturación, impuestos y estados conciliados en el servidor. |
| Cuotas a alumnos | Registro manual y mensajes editables. WhatsApp abre el mensaje para revisión de la academia. | Evaluar contacto, privacidad y condiciones aplicables al mercado. Mantener este flujo separado de los cargos de la suscripción. |
| Formularios | Validación de campos y longitudes, sin envío público a servidor. El contacto público abre WhatsApp. | Validador del servidor y controles de abuso para cualquier formulario que se conecte a un endpoint real. |
| Privacidad y dominio | Preferencias de almacenamiento, páginas bilingües, cabeceras, SEO y 404 | Dominio y DNS, TLS del alojamiento y datos legales del operador, política aplicable, consentimiento de mercado, propiedad de Search Console y cuenta de analítica. |

Mantén las claves del procesador, credenciales OAuth y bases de datos en el servidor. Usa únicamente datos ficticios en la demo.
