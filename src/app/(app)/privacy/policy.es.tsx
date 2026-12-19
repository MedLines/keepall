import Link from "next/link";
import type { SitePath } from "../../website-routes";

/** The privacy policy's Spanish text, section for section with ./policy.tsx. */
export function PrivacyPolicyEs({ path }: { path: SitePath }) {
  return (
    <>
      <time className="kw-date" dateTime="2026-12-19">Última actualización: 19 de diciembre de 2026</time>

      <section id="local-library" aria-labelledby="local-library-title">
        <h2 id="local-library-title">Dónde vive su biblioteca</h2>
        <p>Keepall guarda sus enlaces, notas, artículos guardados, imágenes, videos, documentos, colecciones y etiquetas en IndexedDB, la base de datos local de su navegador. La búsqueda, la importación de archivos y las ediciones se realizan en este dispositivo. Algunas preferencias de apariencia y de interfaz también usan el almacenamiento local del navegador.</p>
        <p>No necesita una cuenta de Keepall. Keepall no sube su biblioteca a una cuenta en la nube ni la sincroniza automáticamente entre dispositivos.</p>
        <p>Cada perfil de navegador y cada dispositivo tiene su propia biblioteca. El almacenamiento del navegador también pertenece a una dirección de sitio concreta, incluidos su protocolo, su nombre de host y su puerto. Otra dirección de Keepall puede abrir una biblioteca distinta. En iPhone y iPad, la app de la pantalla de inicio tiene un almacenamiento distinto del de Safari. Use una copia de seguridad para trasladar lo guardado entre ellas.</p>
      </section>

      <section id="network" aria-labelledby="network-title">
        <h2 id="network-title">Vistas previas de enlaces y captura de artículos</h2>
        <p>Mientras hay conexión, Keepall puede enviar la URL de un enlace guardado a su servicio de vistas previas para obtener un título, una descripción y una imagen de portada. El servicio solicita el sitio web enlazado y puede solicitar una imagen a su servidor. Las imágenes de vista previa descargadas se guardan en su biblioteca local.</p>
        <p>Elegir Guardar para leer sin conexión o Actualizar el artículo guardado envía la URL de ese enlace al servidor de Keepall. El servidor solicita la página pública y las imágenes compatibles del artículo, y luego devuelve una copia legible para guardarla localmente. No inicia sesión en el sitio web ni usa las cookies de su navegador.</p>
        <p>Estas solicitudes comparten la URL, incluida cualquier información de su ruta o de su consulta, con el servicio de Keepall y con los servidores solicitados. No incluyen sus notas personales, colecciones, etiquetas ni otros elementos de la biblioteca. Un enlace se guarda igualmente cuando su vista previa no está disponible. La lectura de un artículo guardado usa la copia local.</p>
      </section>

      <section id="remote-media" aria-labelledby="remote-media-title">
        <h2 id="remote-media-title">Iconos de sitios web y otras solicitudes remotas</h2>
        <p>Cuando un enlace no tiene una imagen de vista previa guardada localmente, Keepall puede cargar el icono de su sitio web desde el servicio de favicons de Google. Esa solicitud incluye el nombre de host del enlace guardado. Si el icono no se puede cargar, Keepall puede solicitar el favicon del propio sitio web. Esos servidores reciben solicitudes normales del navegador.</p>
        <p>Abrir un enlace de origen visita el sitio web original, sujeto a las prácticas de privacidad de ese sitio. Guardar una imagen de la web con Keepall Capture solicita los bytes de la imagen a su servidor. Los archivos importados, los medios guardados localmente y las imágenes de los artículos guardados se abren desde el almacenamiento del navegador. Las imágenes de Markdown que apuntan a sitios web remotos no se cargan dentro de las notas ni de los documentos importados.</p>
        <p>La extensión de Chrome tiene sus propios permisos y su propio almacenamiento temporal de captura. Lea los <Link href={path("/extension-privacy")}>detalles de privacidad de Keepall Capture</Link> sobre esas acciones.</p>
      </section>

      <section id="agents" aria-labelledby="agents-title">
        <h2 id="agents-title">Agentes de IA que usted conecta</h2>
        <p>El acceso de agentes está desactivado hasta que conecte un agente en <Link href="/settings#agents-connect-heading">Configuración</Link>. Un agente conectado, como Claude Code, Codex u OpenCode, accede a su biblioteca a través del relé de Keepall, un pequeño servicio en Cloudflare. Mientras Keepall o su extensión están abiertos, su navegador mantiene una conexión con el relé y responde al agente desde su biblioteca local.</p>
        <p>Las solicitudes y las respuestas van cifradas de extremo a extremo entre su navegador y la computadora del agente, con una clave creada al conectarlo. El relé reenvía mensajes cifrados y no puede leerlos. Ve un identificador de canal aleatorio, el tamaño y el momento de los mensajes y las direcciones de red de ambos lados, y no conserva ningún mensaje. Cloudflare puede registrar las solicitudes según sus propias políticas.</p>
        <p>Lo que lee un agente sale de su navegador. El programa del agente lo descifra en su computadora y normalmente lo envía a su proveedor de IA, como Anthropic u OpenAI, sujeto a las prácticas de privacidad de ese proveedor. Elija qué puede hacer cada agente: solo leer, sugerir cambios para que usted los revise o hacer cambios pequeños directamente. Keepall registra cada cambio de un agente con una copia de lo que reemplazó para que pueda deshacerlo. Si tiene configurada una carpeta de copias de seguridad, al aprobar sugerencias primero se guarda una copia de seguridad. Desconecte un agente en Configuración para revocar su clave.</p>
      </section>

      <section id="hosting" aria-labelledby="hosting-title">
        <h2 id="hosting-title">Alojamiento y analítica</h2>
        <p>Keepall está alojado en Vercel. Cargar el sitio web y usar sus servicios de vistas previas o de artículos genera solicitudes de red que pueden producir registros de alojamiento. La app incluye Vercel Web Analytics para obtener información agregada de visitas y páginas vistas.</p>
        <p>También usa PostHog para medir cómo se usa Keepall: abrir la ventana de guardado, guardar o importar elementos y su procedencia, añadir los ejemplos, las búsquedas y los elementos abiertos, las copias de seguridad, las revisiones de cambios de agentes, instalar la app y los clics en el enlace de Chrome Web Store, además de un recuento diario de elementos, colecciones, etiquetas y agentes conectados. Estos eventos solo contienen tipos, cantidades y resultados. Nunca incluyen títulos, enlaces, notas, archivos, nombres de colecciones o etiquetas, ni términos de búsqueda. Las direcciones de las páginas se envían sin sus términos de búsqueda y sin los identificadores de los elementos. Los eventos pasan por keepall.app de camino a PostHog, en la UE. PostHog guarda un identificador anónimo en este navegador en lugar de una cookie, y respeta Do Not Track. Puede desactivar estos eventos para este navegador en <Link href="/settings#usage-stats-heading">Configuración</Link>.</p>
        <p>Keepall no envía sus notas, sus archivos guardados ni la base de datos de su biblioteca a la analítica, y no usa el contenido guardado en la biblioteca para publicidad. Los servicios de red siguen recibiendo las solicitudes descritas arriba.</p>
      </section>

      <section id="deletion" aria-labelledby="deletion-title">
        <h2 id="deletion-title">Eliminación y límites del almacenamiento del navegador</h2>
        <p>Eliminar un elemento lo mueve a la papelera. Elimínelo definitivamente desde la papelera o vacíe la papelera para quitarlo de la biblioteca actual. Las copias que haya en copias de seguridad existentes se mantienen hasta que elimine esos archivos de copia de seguridad.</p>
        <p>Borrar los datos del sitio de Keepall elimina la biblioteca local y su configuración. Los navegadores también pueden eliminar el almacenamiento según sus políticas de limpieza o cuando queda poco espacio en el dispositivo. Keepall solicita protección de almacenamiento persistente, pero es su navegador quien decide si la concede. La protección no le impide borrar los datos del sitio.</p>
        <p>Keepall no tiene ninguna copia de su biblioteca en un servidor que pueda restaurar por usted. Evite la navegación privada para lo que quiera conservar y <Link href={path("/help/storage-and-backups")}>guarde una copia de seguridad aparte</Link>.</p>
      </section>

      <section id="backups" aria-labelledby="backups-title">
        <h2 id="backups-title">Copias de seguridad bajo su control</h2>
        <p>Exportar copia de seguridad, en <Link href="/settings#backup-heading">Configuración</Link>, descarga un archivo .keepall.zip con los datos de la biblioteca y los archivos guardados, incluidos los artículos guardados y los elementos de la papelera. Importarlo en otro navegador o dispositivo traslada una copia. No conecta ni sincroniza las dos bibliotecas.</p>
        <p>Las copias de seguridad en carpeta son opcionales y requieren un navegador que admita el acceso a carpetas y su permiso para escribir en la carpeta elegida. Mientras Keepall está abierto, los datos de la biblioteca que cambian se copian aproximadamente cada 30 minutos. Las pestañas inactivas, la pérdida del permiso o un dispositivo en suspensión pueden retrasar una copia de seguridad. Keepall conserva las tres copias de seguridad verificadas más recientes de esta biblioteca. Desactivar las copias de seguridad en carpeta deja en su lugar los archivos completados.</p>
        <p>Keepall no protege con contraseña ni cifra las copias de seguridad. Cualquiera que tenga acceso a un archivo de copia de seguridad puede leer su contenido. Si elige una carpeta gestionada por otro servicio de almacenamiento o sincronización, ese servicio puede copiar los archivos según su propia configuración y sus prácticas de privacidad. Guarde una copia en otro lugar si necesita protección frente a la pérdida de este dispositivo.</p>
      </section>

      <section id="offline" aria-labelledby="offline-title">
        <h2 id="offline-title">El acceso sin conexión tiene límites</h2>
        <p>Abra Keepall primero con conexión para que el navegador pueda guardar la app en caché. Mientras esos archivos y su biblioteca sigan disponibles, puede recorrer, buscar, editar y leer sin conexión el contenido guardado localmente. Una primera visita o una página que no esté en caché necesitan conexión.</p>
        <p>Los sitios web originales, las vistas previas nuevas, la captura y la actualización de artículos y la descarga de imágenes de la web necesitan internet. Lea la <Link href={path("/help/offline")}>guía sin conexión</Link> para conocer los pasos de preparación y recuperación.</p>
      </section>

      <section id="contact" aria-labelledby="contact-title">
        <h2 id="contact-title">Mensajes de contacto</h2>
        <p>El <Link href={path("/contact")}>formulario de contacto</Link> le permite escribir una solicitud de soporte, informar de un error o sugerir una mejora. Cuando el envío por correo electrónico está disponible y elige Enviar mensaje, su nombre, su correo electrónico de respuesta, el tema, el mensaje y cualquier detalle del error que escriba llegan al servidor de Keepall, a Resend y a la bandeja de entrada de soporte para que podamos responder.</p>
        <p>El formulario no adjunta su biblioteca, sus archivos guardados ni los datos de su navegador. Keepall guarda los campos enviados, la hora del envío y el estado de la notificación por correo electrónico en su base de datos de soporte hasta que se eliminen manualmente. Las notificaciones por correo electrónico también se conservan en el proveedor de correo y en la bandeja de entrada de soporte, según sus propias políticas de conservación. No incluya contenido delicado de su biblioteca y nunca incluya un archivo de copia de seguridad.</p>
        <p>Para limitar los envíos no deseados, Keepall permite hasta tres mensajes por hora por correo electrónico y dirección de red. El limitador guarda hashes con clave secreta del correo electrónico y de la dirección de red, no las direcciones de red en bruto. Los registros inactivos del limitador con más de dos días se eliminan cuando se guarda el estado de una notificación; si no hay envíos nuevos, la limpieza espera. Los proveedores de alojamiento pueden registrar por separado las direcciones de las solicitudes.</p>
        <p>Si el envío por correo electrónico no está disponible, el formulario se lo indica antes de enviar. Copiar informe pone el texto en su portapapeles. Abrir la alternativa de GitHub envía los detalles del informe a GitHub para preparar una incidencia y deja fuera su nombre y su correo electrónico. Usted decide si lo publica. Las incidencias de GitHub son públicas.</p>
      </section>
    </>
  );
}
