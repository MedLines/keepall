import type { ChangelogEntry } from "./entries";

/**
 * The changelog in Spanish, entry for entry with ./entries.ts. Ids, dates, section labels, and guide
 * paths stay as in English; the page translates the labels and localises the paths.
 */
export const changelogEntries: ChangelogEntry[] = [
  {
    id: "2026-12-24-safer-edits-and-faster-items",
    date: "2026-12-24",
    title: "Cambios más seguros y elementos que se abren al instante",
    summary: "Keepall protege sus cambios cuando usa dos pestañas o combina dos dispositivos, pregunta antes de perder cambios sin guardar y abre los elementos más rápido.",
    sections: [
      { label: "Improved", notes: [
        "Al combinar una copia de seguridad, se conserva el cambio de texto hecho en un solo dispositivo. Si modificó la misma nota en los dos, la nota conserva ambas versiones, una debajo de la otra. Actualice Keepall en todos los dispositivos antes de combinar. La primera combinación posterior puede conservar ambas versiones de un texto editado antes.",
        "Los elementos se abren al instante desde la biblioteca, sin esperar a la red. Las bibliotecas grandes responden más rápido al buscar o al volver a la pestaña.",
        "Keepall comprueba cada copia de seguridad antes de descargarla. Si un archivo que falta impide crearla, indica qué elementos hay que corregir.",
      ] },
      { label: "Fixed", notes: [
        "Al editar el mismo elemento en dos pestañas, el segundo guardado ya no reemplaza al primero. Si el mismo texto cambió en ambas, Keepall detiene el guardado y le muestra primero la versión más reciente.",
        "Volver atrás, recargar la página o cerrar una pestaña con cambios sin guardar en un editor ahora pide confirmación. El texto escrito en Guardar elemento se mantiene al adjuntar imágenes o un video.",
        "Después de una búsqueda o un filtro, los enlaces de etiqueta, colección y Sin clasificar de un elemento abierto vuelven a llevarlo al lugar correcto.",
        "Los marcadores importados conservan intactas las direcciones y etiquetas que contienen un &. Los enlaces que solo se diferencian por el puerto se guardan por separado.",
      ] },
    ],
    guides: [{ label: "Importar una copia de seguridad de Keepall", href: "/help/import#backup" }],
  },
  {
    id: "2026-12-20-phone-library",
    date: "2026-12-20",
    title: "Más espacio para su biblioteca en el teléfono",
    summary: "En un teléfono, la biblioteca ocupa todo el ancho de la pantalla, bajo una barra superior más corta.",
    sections: [
      { label: "Improved", notes: [
        "La barra lateral ya no ocupa una franja de la pantalla. Ábrala con el botón que está junto a la búsqueda. Al principio está cerrada.",
        "La barra superior ocupa dos líneas en lugar de tres: primero la búsqueda y Guardar elemento, y después los controles de vista.",
      ] },
    ],
  },
  {
    id: "2026-12-19-start-cards-and-capture",
    date: "2026-12-19",
    title: "Primeros pasos más fáciles y Keepall Capture 0.7.1",
    summary: "Una biblioteca vacía ahora muestra cuatro formas de empezar, y la última versión de Keepall Capture está en Chrome Web Store.",
    sections: [
      { label: "New", notes: [
        "Una biblioteca vacía ofrece cuatro tarjetas: guardar el primer elemento, probar con ejemplos, importar sus marcadores o instalar la extensión de Chrome.",
        "Los ejemplos muestran todos los tipos de elementos: notas, enlaces, imágenes, un video y un PDF. Quitar los ejemplos, en la parte superior de la biblioteca, los mueve todos a la papelera.",
        "Desde una biblioteca vacía, elija el archivo de marcadores de su navegador y se importará enseguida. Puede deshacerlo.",
        "Keepall Capture 0.7.1 está en Chrome Web Store, en francés, árabe y español. Sigue el idioma de Chrome.",
      ] },
      { label: "Fixed", notes: [
        "Con Keepall Capture 0.7.1, los agentes conectados siguen teniendo acceso a su biblioteca después de que la extensión se actualice o se recargue.",
        "El aviso de guardado de Keepall Capture vuelve a cerrarse solo cuando el puntero sale de él.",
      ] },
    ],
    guides: [{ label: "Importar marcadores del navegador", href: "/help/import#bookmarks" }],
  },
  {
    id: "2026-12-18-usage-stats-switch",
    date: "2026-12-18",
    title: "Elija si quiere compartir estadísticas de uso",
    summary: "Keepall cuenta qué funciones se usan, nunca lo que guarda. Ahora puede desactivarlo.",
    sections: [
      { label: "New", notes: [
        "En Configuración, General, ponga Compartir estadísticas de uso anónimas en Desactivado. La elección se aplica a este navegador. Si su navegador envía Do Not Track, ya está desactivado.",
        "Keepall cuenta el uso de las funciones desde el 12 de diciembre. Nunca envía títulos, enlaces, notas, archivos ni términos de búsqueda.",
      ] },
    ],
    guides: [{ label: "Qué se comparte", href: "/privacy#hosting" }],
  },
  {
    id: "2026-12-02-tab-stays-in-dialogs",
    date: "2026-12-02",
    title: "El teclado se queda donde usted trabaja",
    summary: "Recorrer un cuadro de diálogo o un panel con Tab ya no lo lleva a la página de detrás, y las pestañas del navegador conservan el nombre de su página.",
    sections: [
      { label: "Fixed", notes: [
        "Pulsar Tab o Mayús+Tab rápidamente en un cuadro de diálogo o un panel, como Guardar elemento, Vaciar la papelera o la organización de un elemento, mantiene el foco del teclado dentro en lugar de pasarlo a la página de detrás.",
        "Las pestañas del navegador ya no muestran a veces Keepall, o un título en inglés, en lugar del nombre de la página.",
      ] },
    ],
  },
  {
    id: "2026-12-01-open-source-licenses",
    date: "2026-12-01",
    title: "El software de código abierto que hay en Keepall",
    summary: "Una página de Licencias muestra el software de código abierto con el que está hecho Keepall.",
    sections: [
      { label: "New", notes: [
        "Licencias, enlazada desde el pie de página del sitio y desde Configuración, muestra cada paquete y cada fuente de código abierto que incluye Keepall, con el texto completo de su licencia.",
      ] },
    ],
    guides: [{ label: "Licencias de código abierto", href: "/licenses" }],
  },
  {
    id: "2026-11-30-tab-names-and-note-compare",
    date: "2026-11-30",
    title: "Pestañas con nombre y cambios de notas lado a lado",
    summary: "Distinga sus pestañas de Keepall de un vistazo y vea exactamente cómo quiere cambiar un agente una nota.",
    sections: [
      { label: "New", notes: [
        "Las pestañas del navegador muestran la página abierta, como una colección, una etiqueta, un elemento, la Papelera o una sección de Configuración, seguida de Keepall, para distinguir fácilmente varias pestañas abiertas.",
        "En Revisión de agentes, Comparar abre un cambio de nota sugerido junto a la nota tal como está ahora, línea a línea o tal como se verá. En un teléfono, cambie entre Ahora y Tras este cambio.",
      ] },
      { label: "Improved", notes: [
        "Después de aplicar sugerencias, el resultado muestra cada elemento que cambiaron o guardaron, con un enlace a cada uno.",
      ] },
    ],
    guides: [{ label: "Usar Keepall con agentes de IA", href: "/help/ai-agents" }],
  },
  {
    id: "2026-11-29-french-arabic-spanish",
    date: "2026-11-29",
    title: "Keepall en francés, árabe y español",
    summary: "Use Keepall, y lea su sitio web y la Ayuda, en francés, árabe o español. En árabe, todo se lee de derecha a izquierda.",
    sections: [
      { label: "New", notes: [
        "Elija su idioma en Configuración, General, Apariencia, Idioma. La elección se guarda en este dispositivo. Si su navegador prefiere el francés, Keepall se abre en francés.",
        "Personas que los hablan con fluidez aún están revisando el árabe y el español, así que Keepall no los elige según el idioma de su navegador. Elíjalos en Configuración.",
        "El sitio web y la Ayuda tienen páginas en francés, árabe y español. Cambie de idioma con los enlaces al pie de cada página. Con un idioma elegido en la aplicación, la Ayuda se abre en ese idioma.",
        "En árabe, la aplicación y el sitio web se muestran de derecha a izquierda. Keepall Capture sigue el idioma de Chrome, incluida la dirección de derecha a izquierda, a partir de la versión 0.7.0.",
      ] },
    ],
  },
  {
    id: "2026-11-27-jump-palette-and-checklists",
    date: "2026-11-27",
    title: "Vaya a cualquier colección o etiqueta y marque sus listas de tareas",
    summary: "Encuentre una colección o una etiqueta desde un solo cuadro de búsqueda y marque las tareas de una nota Markdown donde la lee.",
    sections: [
      { label: "New", notes: [
        "Pulse Ctrl+K (Cmd+K en un Mac) o elija Ir a… en la barra lateral para buscar sus colecciones y etiquetas. Use las flechas e Intro para abrir una. Una vista previa muestra cuántos elementos tiene y los más recientes, con Abrir y Eliminar, además de Fijar y Cambiar nombre en las colecciones.",
        "Marque las casillas de una lista de tareas Markdown en la propia página de la nota. La nota se guarda al instante.",
      ] },
      { label: "Improved", notes: [
        "La barra lateral mantiene a la vista sus colecciones fijadas. Colecciones y Etiquetas abren la misma búsqueda, mostrando solo ese tipo.",
      ] },
    ],
    guides: [{ label: "Dar formato a una nota con Markdown", href: "/help/notes#format" }],
  },
  {
    id: "2026-11-23-agents-save-files-and-markdown",
    date: "2026-11-23",
    title: "Los agentes guardan archivos, y usted lo ve todo antes",
    summary: "Un agente conectado puede guardar imágenes, videos, PDF y archivos Markdown o de texto, y cada elemento nuevo aparece en su revisión antes de guardarse. Las notas en Markdown pueden resaltar texto con el color de acento de Keepall.",
    sections: [
      { label: "New", notes: [
        "Los agentes pueden guardar lo mismo que usted: imágenes o una galería de ellas, videos MP4 y WebM, PDF y archivos Markdown o de texto, desde su computadora o desde una dirección web. Los archivos se guardan igual que con Añadir archivos, con los mismos límites de tamaño.",
        "En una nota en Markdown, ==texto== resalta las palabras con el color de acento rosa de Keepall, en la biblioteca, en las vistas previas y en Keepall Capture.",
      ] },
      { label: "Improved", notes: [
        "Las notas, los enlaces y los archivos nuevos de un agente se abren en Revisión de agentes con todo su contenido antes de guardarse. Guarde cada uno en su biblioteca, cambie antes su colección o sus etiquetas, o elija No guardar.",
        "Las notas que un agente escribe en Markdown se guardan como Markdown, así que los títulos, las listas de tareas y las tablas se ven como deben.",
      ] },
      { label: "Fixed", notes: [
        "Al terminar el último elemento en Revisar uno por uno aparece Revisión completada en lugar de cerrarse la revisión.",
        "La ficha de una nota nueva en Revisión de agentes muestra su texto, y no solo su título, bajo el control de selección.",
      ] },
    ],
    guides: [
      { label: "Usar Keepall con agentes de IA", href: "/help/ai-agents" },
      { label: "Dar formato a una nota con Markdown", href: "/help/notes#format" },
    ],
  },
  {
    id: "2026-11-22-connect-ai-agents",
    date: "2026-11-22",
    title: "Conecte un agente de IA a su biblioteca",
    summary: "Deje que Claude Code, Codex, OpenCode u otro agente busque en su biblioteca, vea sus imágenes guardadas y le ayude a organizarla, con cifrado de extremo a extremo y bajo su revisión.",
    sections: [
      { label: "New", notes: [
        "En Configuración, Agentes, elija su agente y qué puede hacer: Solo lectura, Sugerir cambios o Hacer cambios. Keepall le da un único paso de configuración para pegar en el agente. No tiene que instalar nada más.",
        "Un agente conectado puede buscar en su biblioteca, leer los elementos completos, ver las imágenes guardadas, añadir etiquetas y notas, mover elementos entre colecciones, cambiar el nombre de colecciones, mover elementos a la papelera y guardar enlaces y notas nuevos.",
        "Con Sugerir cambios, no cambia nada hasta que usted lo revise. Revisión de agentes, en la barra lateral, muestra las sugerencias pendientes como fichas de la biblioteca. Abra una para ver el elemento y luego acepte, cambie u omita cada sugerencia, o aplique o rechace el resto de una vez.",
        "Cada cambio de un agente guarda una copia de lo que reemplazó. Cambios recientes, en Configuración, muestra lo que hizo cada agente, y Deshacer lo recupera sin tocar lo que usted haya editado después. Si tiene configurada una carpeta de copias de seguridad, al aprobar sugerencias primero se guarda una copia de seguridad.",
      ] },
      { label: "Improved", notes: [
        "Las solicitudes y las respuestas van cifradas entre su navegador y la computadora del agente. El relé de Keepall las transmite sin poder leerlas. Lo que lee un agente se envía a su proveedor de IA, como todo lo que comparte con ese agente.",
        "El agente puede acceder a su biblioteca mientras haya una pestaña de Keepall abierta. A partir de la versión 0.6.0, Keepall Capture la mantiene accesible mientras Chrome está en marcha y muestra las sugerencias pendientes en su icono de la barra de herramientas.",
      ] },
    ],
    guides: [
      { label: "Conectar un agente", href: "/settings#agents-connect-heading" },
      { label: "Qué reciben los agentes y el relé", href: "/privacy#agents" },
    ],
  },
  {
    id: "2026-11-12-capture-screenshots-and-notices",
    date: "2026-11-12",
    title: "Capturas de páginas, paquetes de contexto y avisos de guardado más estables",
    summary: "Añada capturas de pantalla a los enlaces guardados, exporte su biblioteca para un agente de IA y confíe en avisos de Capture que se quedan en su sitio cuando algo falla.",
    sections: [
      { label: "New", notes: [
        "Después de que Keepall Capture guarde una página, elija el botón de la cámara en el aviso para añadir al enlace una captura de lo que hay en pantalla. Desplácese y añada más, hasta ocho. También puede hacer clic derecho en una zona vacía de una página y elegir Guardar la página con una captura de pantalla. Cada enlace muestra sus capturas en una sección que puede abrir en pantalla completa, y puede elegir una como portada de la ficha o quitarla.",
        "Exportar para un agente de IA convierte los resultados actuales o los elementos seleccionados en un paquete de contexto: un ZIP con una ficha en Markdown por cada elemento, un manifiesto y, si lo elige, los archivos originales. Antes de descargar verá el número de elementos y una estimación del tamaño del texto, y podrá copiar una línea para el AGENTS.md de su proyecto.",
      ] },
      { label: "Improved", notes: [
        "Los avisos de guardado se quedan en pantalla después de un error y explican qué falló, con un botón para abrir la configuración cuando la causa es la conexión o un permiso. Una insignia de guardado en el icono de la barra de herramientas muestra cada guardado en curso.",
        "Pulse Alt+Mayús+K para llevar el foco del teclado al aviso de guardado. Los lectores de pantalla anuncian los avisos, y el foco vuelve a la página cuando descarta uno o elige Deshacer. Los avisos también aparecen por encima de las ventanas emergentes de los sitios web.",
        "El panel de captura ya no guarda al pulsar Intro, puede guardar mientras las colecciones aún se cargan y se recupera de un guardado interrumpido. Si un enlace cambió en Keepall mientras el panel estaba abierto, carga la versión más reciente y conserva lo que escribió.",
        "La página de Opciones comprueba la conexión con su biblioteca al abrirse. El campo de dirección sigue disponible para ejecutar Keepall localmente durante el desarrollo.",
      ] },
      { label: "Fixed", notes: [
        "Escribir en la búsqueda del organizador del aviso ya no activa los atajos de teclado propios de un sitio web.",
      ] },
    ],
    guides: [{ label: "Guardar archivos desde Chrome", href: "/help/chrome-capture#local-files" }],
  },
  {
    id: "2026-10-19-trash-undo-and-untitled-notes",
    date: "2026-10-19",
    title: "Deshacer se queda en la barra de la biblioteca",
    summary: "Un elemento eliminado puede volver desde el mismo lugar donde estaba trabajando, y las notas sin título siguen siendo legibles.",
    sections: [
      { label: "Improved", notes: [
        "Después de mover un elemento a la papelera, Deshacer aparece unos segundos en la barra superior de la biblioteca. No empuja las fichas hacia abajo. Pasar el puntero, el foco, una biblioteca ocupada o una pestaña oculta lo mantienen disponible. Si deshacer falla, el aviso se queda hasta que lo descarte.",
      ] },
      { label: "Fixed", notes: [
        "Una nota sin título ya no repite su primera línea como título y como cuerpo.",
      ] },
    ],
    guides: [{ label: "Restaurar elementos de la papelera", href: "/help/collections-and-tags#trash" }],
  },
  {
    id: "2026-10-08-capture-files-and-contact",
    date: "2026-10-08",
    title: "Guarde archivos desde Chrome y pida ayuda",
    summary: "Keepall Capture puede guardar archivos locales desde la página en la que está. Contacto está abierto para preguntas, errores e ideas.",
    sections: [
      { label: "New", notes: [
        "En el panel de captura, elija Añadir archivos para imágenes, videos MP4 o WebM, PDF, texto y Markdown, o pegue una imagen. Esos archivos se convierten en elementos propios de la biblioteca. Los archivos de tipos distintos se guardan por separado, con progreso, reintento y cancelación. Importación en lote abre el cuadro de importación de Keepall y conserva el borrador del panel.",
        "Haga clic derecho en el icono de la extensión y elija Abrir la biblioteca de Keepall para pasar a una pestaña de la biblioteca abierta o abrir una nueva.",
        "Contacto acepta solicitudes de ayuda, informes de errores e ideas. Los informes de errores piden su navegador, los pasos que siguió y lo que falló. Las incidencias de GitHub siguen disponibles si prefiere un informe público.",
      ] },
    ],
    guides: [
      { label: "Guardar archivos desde Chrome", href: "/help/chrome-capture#local-files" },
      { label: "Abrir su biblioteca desde Capture", href: "/help/chrome-capture#find-saves" },
      { label: "Contactar con Keepall", href: "/contact" },
    ],
  },
  {
    id: "2026-10-07-read-find-and-review",
    date: "2026-10-07",
    title: "Lea más. Encuentre más. Vacíe Sin clasificar.",
    summary: "Artículos guardados, colores de las imágenes, texto de las capturas de pantalla y una forma de organizar sin distracciones lo que guardó para más tarde.",
    sections: [
      { label: "New", notes: [
        "Guarde un artículo legible desde los datos de un enlace para leerlo sin conexión. Los títulos, las listas, los enlaces y las imágenes compatibles del artículo se quedan con la copia guardada. Busque en su texto e inclúyalo en la copia de seguridad de su biblioteca.",
        "Extraiga una paleta de cada imagen guardada. Copie el código hexadecimal de una muestra o busque tonos parecidos con color:red o color:#FF0000. Combine los filtros de color con palabras para afinar los resultados.",
        "Lea en su dispositivo el texto en inglés de las capturas de pantalla. Copie el resultado o encuentre la imagen por sus palabras en la búsqueda de la biblioteca. El reconocimiento tiene progreso, cancelación y reintento; los resultados guardados y las paletas viajan con sus copias de seguridad.",
        "Revise Sin clasificar elemento por elemento. Elija una colección, añada etiquetas, clasifique y siga, omita o mueva un elemento a la papelera. Deshacer vuelve a la acción anterior, incluso después del último elemento.",
        "Elija sus propios atajos para guardar, buscar, cuadrícula o lista y Vista previa en Configuración. Grabe una sola tecla o una combinación, revísela y confirme. Restablezca los valores predeterminados cuando lo necesite.",
        "Pase el puntero sobre la ficha de un video para ver una vista previa breve y sin sonido antes de abrirlo. Las vistas previas se detienen al salir de la ficha o al desplazarse, y respetan la preferencia de movimiento reducido.",
      ] },
      { label: "Improved", notes: [
        "Las bibliotecas vacías ofrecen un primer guardado, la importación de marcadores y la restauración de una copia de seguridad. Los estados vacíos de la búsqueda facilitan borrar los filtros y buscar en toda la biblioteca.",
        "Las importaciones de marcadores, archivos y copias de seguridad muestran el progreso. Cancele de forma segura una importación en curso; las importaciones de archivos completadas se conservan, y la restauración de una copia de seguridad protege la biblioteca de una restauración parcial.",
        "El visor de video tiene controles de reproducción comunes, desplazamiento por el video, volumen, velocidad de reproducción y pantalla completa. Las paletas de las imágenes y el texto de las capturas quedan debajo de su imagen y se pueden contraer por separado.",
        "Elija Automático o una, dos o tres columnas en la vista de lista. Las filas compactas mantienen las notas, las etiquetas y la colección cerca de cada elemento, con un desplazamiento y un cambio de tamaño de la barra lateral más estables.",
      ] },
      { label: "Fixed", notes: [
        "Abra la vista completa de un enlace guardado desde el menú del elemento, con el mismo elemento que tenía en la vista previa.",
        "Las secciones de Configuración cambian sin parpadeos. Pasar un PDF entre Páginas y Continua mantiene estable el diseño del visor.",
        "Guardar artículos funciona a través de la app pública, incluidas las imágenes compatibles del artículo. Las ediciones y las actualizaciones de la vista previa conservan los cambios de cada una.",
      ] },
    ],
    guides: [
      { label: "Colores de las imágenes y texto de las capturas", href: "/help/images-and-videos#palette" },
      { label: "Revisar Sin clasificar", href: "/help/collections-and-tags#unsorted-review" },
      { label: "Elegir los atajos de la app", href: "/help/collections-and-tags#app-shortcuts" },
      { label: "Guardar artículos para leer sin conexión", href: "/help/saved-articles" },
    ],
  },
  {
    id: "2026-10-06-pdf-documents",
    date: "2026-10-06",
    title: "Los PDF también tienen sitio en su biblioteca",
    summary: "Guarde los documentos junto a todo lo demás y encuéntrelos por el texto que contienen.",
    sections: [
      { label: "New", notes: [
        "Importe PDF locales, léalos en la vista Páginas o Continua, acerque, seleccione texto y descargue el original. Añada un título, una nota personal, etiquetas y una colección sin cambiar el propio PDF.",
        "Busque en el texto seleccionable de los PDF con fragmentos resaltados. Los PDF escaneados se pueden ver, pero sus imágenes de página no se pueden buscar. La visualización y la extracción de texto se realizan en su dispositivo.",
      ] },
    ],
    guides: [{ label: "Importar y leer documentos", href: "/help/import#documents" }],
  },
  {
    id: "2026-10-05-folder-backups-and-text-files",
    date: "2026-10-05",
    title: "Copias de seguridad automáticas en carpeta y archivos editables",
    summary: "Una copia de recuperación que se mantiene al día con su biblioteca, y un lugar para sus archivos de texto y Markdown.",
    sections: [
      { label: "New", notes: [
        "Elija una carpeta de copias de seguridad en un navegador compatible. Keepall escribe una primera copia y luego copia los datos de la biblioteca que cambian cada 30 minutos mientras la app está abierta. Conserva las tres copias verificadas más recientes.",
        "Importe archivos .txt y .md, edite la copia de Keepall, añada una nota personal y descargue el archivo guardado. Busque en todo el texto, incluido el contenido que queda fuera de una vista previa acortada.",
      ] },
      { label: "Improved", notes: [
        "Importe varios archivos a la vez y reintente los archivos con error sin duplicar los guardados correctos. Los documentos guardados y sus ediciones se incluyen en las copias de seguridad.",
      ] },
      { label: "Fixed", notes: [
        "Una combinación de copia de seguridad fallida revierte sus cambios, así que una restauración interrumpida no deja la biblioteca cambiada a medias. Los resultados de búsqueda se mantienen estables mientras escribe.",
      ] },
    ],
    guides: [
      { label: "Configurar las copias de seguridad en carpeta", href: "/help/storage-and-backups#automatic" },
      { label: "Importar texto y Markdown", href: "/help/import#documents" },
    ],
  },
  {
    id: "2026-10-02-import-and-folder-previews",
    date: "2026-10-02",
    title: "Traiga una carpeta y mantenga el control de la importación",
    summary: "Un flujo de importación en lote más claro y vistas previas de las colecciones que muestran lo que guardó.",
    sections: [
      { label: "Improved", notes: [
        "Abra las importaciones de marcadores y de carpetas de imágenes desde la acción Importación en lote de Guardar elemento. La preparación de la carpeta muestra el progreso antes de que confirme el guardado.",
        "Quite imágenes sueltas de un guardado pendiente, o quítelas todas. Al volver al panel se conserva el resto de su borrador sin terminar.",
        "Las carpetas de las colecciones muestran vistas previas actualizadas, y los iconos de los enlaces tienen una ubicación más coherente.",
      ] },
    ],
    guides: [{ label: "Traer lo que ya guardó", href: "/help/import" }],
  },
  {
    id: "2026-10-01-browse-with-the-keyboard",
    date: "2026-10-01",
    title: "Recorra sin abrir cada elemento",
    summary: "Siga avanzando por su biblioteca con vistas previas rápidas y navegación con el teclado.",
    sections: [
      { label: "New", notes: [
        "Enfoque un elemento de la biblioteca y use las flechas para recorrerla. Espacio abre la vista previa, las flechas siguen avanzando por los resultados e Intro abre el elemento completo. Esc devuelve el foco al elemento que estaba viendo.",
        "Actualice manualmente la vista previa de un enlace cuando su título o su imagen necesiten otro intento.",
      ] },
      { label: "Improved", notes: [
        "La búsqueda admite frases entre comillas y el orden Más relevantes. La visualización de imágenes ofrece Ajustar y Desplazar, con una opción de fondo para distintas imágenes.",
      ] },
      { label: "Fixed", notes: [
        "Las vistas previas automáticas de enlaces se reanudan después de navegar por las colecciones, y los menús de los elementos se mantienen estables mientras recorre la biblioteca.",
      ] },
    ],
    guides: [{ label: "Recorrer y previsualizar su biblioteca", href: "/help/getting-started#find-it" }],
  },
  {
    id: "2026-09-30-organize-and-restore",
    date: "2026-09-30",
    title: "Más espacio para organizar, más claridad antes de restaurar",
    summary: "Vistas propias para colecciones y etiquetas, y la posibilidad de examinar una copia de seguridad antes de importarla.",
    sections: [
      { label: "New", notes: [
        "Recorra las colecciones y las etiquetas en sus propias vistas de la biblioteca. Use Sin clasificar en el organizador de un elemento o en una acción en lote para quitarle la colección.",
        "Revise el contenido de una copia de seguridad y compárelo con su biblioteca antes de elegir Combinar o Reemplazar. Restaure a la vez varios elementos seleccionados de la papelera.",
      ] },
      { label: "Improved", notes: [
        "La captura y los editores protegen los borradores sin terminar. Las acciones en lote indican los elementos seleccionados que ocultan sus filtros actuales, y la navegación en el móvil se abre en un cuadro de diálogo centrado.",
      ] },
    ],
    guides: [{ label: "Organizar con colecciones y etiquetas", href: "/help/collections-and-tags" }],
  },
  {
    id: "2026-09-27-trash-and-search",
    date: "2026-09-27",
    title: "Una segunda oportunidad para lo eliminado",
    summary: "La papelera permite recuperar lo eliminado, y la búsqueda muestra por qué coincidió un elemento.",
    sections: [
      { label: "New", notes: [
        "Los elementos eliminados van a la papelera. Restaure lo guardado si cambia de opinión, o elimine definitivamente lo que ya no necesite. La eliminación en lote usa el mismo flujo de recuperación.",
      ] },
      { label: "Improved", notes: [
        "La búsqueda resalta las palabras que coinciden y muestra fragmentos del contenido guardado, para reconocer mejor el resultado correcto.",
      ] },
    ],
  },
  {
    id: "2026-09-26-capture-from-the-web",
    date: "2026-09-26",
    title: "Guarde la parte de la página que quiere conservar",
    summary: "Keepall Capture añade más formas de guardar y organizar sin salir de la pestaña.",
    sections: [
      { label: "New", notes: [
        "Haga clic derecho en un enlace, una imagen o un fragmento seleccionado para guardarlo. El texto seleccionado se convierte en una nota de su enlace de origen, y las imágenes conservan su dirección de origen.",
        "Abra un elemento guardado, deshaga un guardado o elija su colección desde la confirmación de la extensión. La configuración de la extensión muestra el atajo asignado y ofrece una comprobación de la conexión.",
      ] },
      { label: "Improved", notes: [
        "Las ediciones sin terminar del panel de captura se conservan en la pestaña actual cuando cierra y vuelve a abrir el panel. Las opciones de tema permiten que la extensión siga su preferencia.",
      ] },
    ],
    guides: [{ label: "Usar Keepall Capture", href: "/help/chrome-capture" }],
  },
  {
    id: "2026-09-24-larger-media-and-galleries",
    date: "2026-09-24",
    title: "Guarde imágenes más grandes y videos locales",
    summary: "Más espacio para sus medios, con una navegación más sencilla por las galerías guardadas.",
    sections: [
      { label: "Improved", notes: [
        "Guarde imágenes de hasta 20 MiB cada una y videos locales de hasta 100 MiB. Los contadores de la galería, la navegación con flechas y el zoom con un clic facilitan explorar los guardados con varias imágenes.",
      ] },
      { label: "Fixed", notes: [
        "Los fallos al capturar imágenes informan de lo que pasó en lugar de dejarle un guardado incompleto.",
      ] },
    ],
    guides: [{ label: "Guardar imágenes y videos", href: "/help/images-and-videos" }],
  },
  {
    id: "2026-09-22-markdown-and-storage-health",
    date: "2026-09-22",
    title: "Dé un poco de estructura a sus notas",
    summary: "Markdown, páginas completas para las notas y una vista más clara del almacenamiento del navegador.",
    sections: [
      { label: "New", notes: [
        "Elija Markdown para las notas, incluidas las notas de enlaces e imágenes. Previsualice títulos, listas y énfasis, y abra la página completa de una nota cuando quiera más espacio para leer.",
        "Configuración muestra el uso del almacenamiento del navegador y si se concedió la protección de almacenamiento persistente.",
      ] },
      { label: "Improved", notes: [
        "La captura tiene un campo de nota visible, y las imágenes de las notas se pueden ver y quitar mientras edita. Las copias de seguridad conservan el Markdown y sus medios guardados.",
      ] },
    ],
    guides: [{ label: "Entender el almacenamiento del navegador", href: "/help/storage-and-backups" }],
  },
  {
    id: "2026-08-28-bookmarks-and-image-folders",
    date: "2026-08-28",
    title: "Traiga consigo lo que ya encontró",
    summary: "Importe marcadores del navegador, carpetas de imágenes u otra biblioteca de Keepall.",
    sections: [
      { label: "New", notes: [
        "Importe el archivo HTML de marcadores de un navegador y use sus carpetas para organizar los enlaces. Importe una carpeta de imágenes con progreso y un aviso de espacio de almacenamiento.",
        "Combine una copia de seguridad de Keepall con la biblioteca actual, o reemplace la biblioteca por el contenido de la copia.",
      ] },
      { label: "Improved", notes: [
        "Las bibliotecas grandes cargan las imágenes mientras recorre y muestran solo los elementos visibles. La navegación por carpetas y las importaciones repetidas gestionan con más eficacia las colecciones grandes.",
      ] },
    ],
    guides: [{ label: "Importar su biblioteca", href: "/help/import" }],
  },
  {
    id: "2026-08-26-grid-list-and-bulk-organization",
    date: "2026-08-26",
    title: "Organice un poco o mucho",
    summary: "Recorra de forma visual, revise una lista u ordene varios elementos a la vez.",
    sections: [
      { label: "New", notes: [
        "Cambie entre cuadrícula y lista, filtre por tipo de elemento y seleccione varios elementos para cambiar a la vez sus etiquetas o su colección.",
        "Fije los elementos importantes dentro de una colección. Elija una colección y etiquetas al guardar, o deje el elemento en Sin clasificar para más tarde.",
      ] },
    ],
  },
  {
    id: "2026-08-21-library-backups",
    date: "2026-08-21",
    title: "Una copia de seguridad que puede llevarse",
    summary: "Exporte su biblioteca y restáurela en otro navegador o en otro dispositivo.",
    sections: [
      { label: "New", notes: [
        "Descargue una copia de seguridad de Keepall y restaure la biblioteca guardada en una sola operación. Su biblioteca se queda en su dispositivo; trasladar una copia de seguridad da a otro navegador su propia copia.",
        "La búsqueda, la colección y el orden de la biblioteca se recuerdan en la dirección de la página, así que al volver a esa dirección recupera la misma vista.",
      ] },
    ],
    guides: [{ label: "Hacer y restaurar copias de seguridad", href: "/help/storage-and-backups#download" }],
  },
  {
    id: "2026-08-20-collections-tags-and-search",
    date: "2026-08-20",
    title: "Un lugar para lo que guarda",
    summary: "Las colecciones, las etiquetas y la búsqueda local llegan a la biblioteca.",
    sections: [
      { label: "New", notes: [
        "Agrupe los elementos guardados en colecciones y conéctelos con etiquetas. Busque en títulos, en el contenido de las notas y en las direcciones de los enlaces, en su dispositivo.",
      ] },
    ],
  },
  {
    id: "2026-08-19-quick-capture",
    date: "2026-08-19",
    title: "Captura rápida de enlaces y notas",
    summary: "El primer flujo para guardar y editar, sin necesidad de cuenta.",
    sections: [
      { label: "New", notes: [
        "Abra la captura con Alt/Option + K para guardar enlaces y notas en su navegador. Edite una nota, el título de un enlace o su dirección después de guardar.",
      ] },
    ],
  },
];
