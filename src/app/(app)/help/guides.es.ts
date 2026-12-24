import savePanelImage from "../../../../public/help/save-panel.webp";
import libraryImage from "../../../../public/marketing/app-library.webp";
import capturePagePoster from "../../../../public/marketing/capture-page-poster.webp";
import captureTextPoster from "../../../../public/marketing/capture-text-poster.webp";
import captureNotesPoster from "../../../../public/marketing/capture-notes-poster.webp";
import captureOrganizePoster from "../../../../public/marketing/capture-organize-poster.webp";
import collectionImage from "../../../../public/marketing/app-collection.webp";
import collectionsOverviewImage from "../../../../public/marketing/app-collections-overview.webp";
import tagsImage from "../../../../public/marketing/app-tags.webp";
import tagsOverviewImage from "../../../../public/marketing/app-tags-overview.webp";
import captureImagePoster from "../../../../public/marketing/capture-image-poster.webp";
import backupSettingsImage from "../../../../public/help/backup-settings.webp";
import bookmarkImportImage from "../../../../public/help/bookmark-import.webp";
import bulkImportImage from "../../../../public/help/bulk-import.webp";
import storageSettingsImage from "../../../../public/help/storage-settings.webp";
import articleImage from "../../../../public/marketing/app-article-reader.webp";
import imageToolsImage from "../../../../public/marketing/app-image-tools.webp";
import videoImage from "../../../../public/marketing/app-video-detail.webp";
import { CHROME_EXTENSION_URL, type Guide } from "./guides";
import { focusedGuides } from "./focused-guides.es";
import { agentsGuide } from "./agents-guide.es";

/**
 * The help guides in Spanish, guide for guide with ./guides.ts. App labels match the Spanish interface
 * (src/i18n/messages/es.ts).
 */
export const guides: Guide[] = [
  {
    slug: "getting-started", category: "Lo básico", title: "Empezar su biblioteca",
    summary: "Guarde su primer enlace, nota, imagen, video o documento. No necesita cuenta.", minutes: "2 min de lectura",
    sections: [
      {
        id: "first-save",
        title: "Guardar un enlace",
        paragraphs: [
          "Guarde una página que quiera volver a leer.",
          "El atajo predeterminado de Guardar elemento es Alt + K en Windows o Linux, u Option + K en Mac. Los controles de los atajos están en Configuración, General, Atajos de la app.",
        ],
        steps: [
          "Copie la dirección de la página.",
          "Abra su biblioteca de Keepall.",
          "Seleccione Guardar elemento.",
          "Pegue la dirección.",
          "Añada una nota, una colección o etiquetas si las necesita.",
          "Seleccione Guardar.",
          "Para cambiar el título más tarde, seleccione Editar en el menú del elemento.",
        ],
        visual: { kind: "image", src: savePanelImage.src, width: 960, height: 2200, alt: "El panel Guardar en Keepall con sus controles de enlace, nota y medios", caption: "Elija Guardar elemento para abrir este panel.", portrait: true },
        note: "Los enlaces nuevos aparecen en Sin clasificar, salvo que elija una colección. Keepall pide una vista previa del enlace mientras hay conexión. Si la vista previa falla, el enlace guardado no se elimina.",
      },
      {
        id: "more-than-links",
        title: "Guardar notas y archivos",
        paragraphs: [
          "Guardar elemento también acepta notas, imágenes pegadas y archivos de su dispositivo. Los documentos compatibles son PDF, Markdown y archivos de texto.",
          "Las notas empiezan como texto sin formato. Markdown añade títulos, listas y otros formatos. Cada elemento guardado también puede tener su propia nota personal.",
        ],
        links: [{ label: "Escribir una nota con formato", href: "/help/notes" }, { label: "Leer archivos de documentos", href: "/help/documents" }, { label: "Ver las imágenes y videos compatibles", href: "/help/images-and-videos" }],
      },
      {
        id: "find-it",
        title: "Encontrar un elemento guardado",
        paragraphs: [
          "La búsqueda encuentra palabras en los elementos guardados. Las colecciones, las etiquetas y los tipos de elemento limitan los resultados. La cuadrícula y la lista ofrecen vistas distintas de los mismos resultados.",
          "El título de un enlace puede abrir el sitio web original. Abrir el elemento completo muestra los datos y artículos guardados. Mover a la papelera conserva el elemento hasta que lo elimine definitivamente.",
        ],
        steps: [
          "Para ver un elemento sin salir de los resultados, seleccione Vista previa.",
          "Para leer los datos guardados, seleccione Abrir el elemento completo en el menú del elemento.",
        ],
        visual: { kind: "video", src: "/marketing/library-demo", poster: libraryImage.src, caption: "Cambie entre la vista de cuadrícula y la de lista de la biblioteca." },
        links: [{ label: "Recorrer con la vista previa rápida", href: "/help/preview" }, { label: "Buscar en su biblioteca", href: "/help/search" }, { label: "Conocer las colecciones y las etiquetas", href: "/help/collections-and-tags" }],
      },
      {
        id: "save-from-browser",
        title: "Guardar desde Chrome",
        paragraphs: [
          "Keepall Capture guarda páginas desde Chrome en una computadora. Instalar Keepall añade un icono de app para la biblioteca. Ambas cosas son opcionales.",
        ],
        links: [{ label: "Configurar la extensión de Chrome", href: "/help/chrome-capture" }, { label: "Instalar Keepall en su dispositivo", href: "/help/install-keepall" }],
      },
    ],
    action: { label: "Abrir su biblioteca", href: "/" },
  },
  {
    slug: "saved-articles", category: "Captura", title: "Guardar artículos para leer sin conexión",
    summary: "Conserve el texto legible de los sitios web junto a sus notas personales.", minutes: "2 min de lectura",
    sections: [
      {
        id: "capture",
        title: "Guardar un artículo",
        paragraphs: [
          "Keepall guarda títulos, párrafos, listas, citas, código y enlaces. También guarda el título, la URL de origen y la fecha de captura.",
          "Los datos disponibles del artículo pueden incluir el autor, la fecha de publicación y el nombre del sitio. Su nota personal se mantiene aparte.",
          "Guardar para leer sin conexión envía la URL al servidor de Keepall. El servidor pide la página pública. La solicitud no incluye notas personales, etiquetas ni colecciones.",
          "La captura necesita conexión a internet. Leer un artículo guardado no vuelve a pedir el sitio web original.",
        ],
        steps: [
          "Guarde el sitio web como enlace.",
          "Seleccione Abrir el elemento completo en el menú del elemento.",
          "Seleccione Guardar para leer sin conexión.",
        ],
      },
      {
        id: "read",
        title: "Leer y buscar un artículo",
        paragraphs: [
          "La lectura sin conexión necesita la app en caché y los datos guardados en el mismo navegador. La búsqueda encuentra el texto, los títulos y los autores de los artículos.",
          "Actualizar el artículo guardado reemplaza la copia guardada por una captura nueva. También da estructura a los artículos antiguos que se guardaron solo como texto.",
          "Cambiar la URL de un enlace elimina su artículo anterior. Cambiar su título o su nota personal conserva el artículo. Abrir el original suele necesitar conexión a internet.",
        ],
        steps: [
          "Seleccione Abrir el elemento completo en el menú del enlace.",
        ],
        visual: { kind: "image", src: articleImage.src, width: articleImage.width, height: articleImage.height, alt: "Un artículo guardado completo con títulos y texto legibles e imágenes guardadas localmente", caption: "Abrir el elemento completo muestra el artículo guardado junto a su nota personal." },
      },
      {
        id: "limits",
        title: "Límites de la captura",
        paragraphs: [
          "Algunos sitios web requieren iniciar sesión, bloquean las solicitudes o cargan el texto mediante scripts. Keepall no inicia sesión ni ejecuta scripts de los sitios web.",
          "Los artículos guardados usan el diseño de lectura de Keepall. Pueden incluir bloques de código, pies de imagen y hasta 16 imágenes guardadas en este dispositivo.",
          "Si una imagen no se puede descargar, queda un espacio reservado en su lugar. Una portada local existente sigue disponible. La captura excluye los estilos del sitio web, los videos y los elementos interactivos.",
          "Una captura fallida conserva el enlace, la nota y cualquier artículo anterior. Las páginas muy grandes pueden superar los límites de captura.",
        ],
        steps: [
          "Cuando mejore la conexión o el sitio web, seleccione Reintentar el guardado del artículo.",
          "Si la captura sigue fallando, abra el sitio web original o importe una copia en TXT, Markdown o PDF.",
        ],
      },
      {
        id: "backup",
        title: "Hacer copias de seguridad de los artículos",
        paragraphs: [
          "Las copias de seguridad de Keepall incluyen el texto, los metadatos y las imágenes de los artículos guardados, junto con el enlace y la nota personal.",
        ],
        steps: [
          "Exporte una copia de seguridad antes de borrar los datos del sitio o cambiar de navegador.",
        ],
        links: [{ label: "Abrir la configuración de copias de seguridad", href: "/settings#backup-heading" }],
      },
    ],
    action: { label: "Abrir su biblioteca", href: "/" },
  },
  {
    slug: "chrome-capture", category: "Captura", title: "Guardar desde Chrome",
    summary: "Añada la extensión y conserve páginas, enlaces, imágenes, fragmentos y archivos locales sin salir del sitio web.", minutes: "5 min de lectura",
    sections: [
      {
        id: "install",
        title: "Añadir Keepall Capture a Chrome",
        paragraphs: [
          "Keepall Capture funciona en Chrome en una computadora. Guarda sin necesidad de tener una pestaña de Keepall abierta.",
        ],
        steps: [
          "Abra el enlace de Chrome Web Store que aparece abajo.",
          "Seleccione Añadir a Chrome.",
          "Lea el mensaje de permisos.",
          "Confirme la instalación.",
          "Abra el menú Extensiones de Chrome.",
          "Fije Keepall Capture.",
        ],
        note: "Las acciones del clic derecho y las herramientas de la confirmación de guardado necesitan Keepall Capture 0.2.0 o posterior. La página Gestionar extensiones de Chrome muestra la versión instalada y las actualizaciones disponibles.",
        links: [{ label: "Añadir Keepall Capture a Chrome", href: CHROME_EXTENSION_URL }],
      },
      {
        id: "save-page",
        title: "Guardar una página",
        paragraphs: [
          "Los enlaces nuevos aparecen en Sin clasificar. Volver a guardar un enlace existente conserva su colección y sus etiquetas.",
          "Las páginas de configuración de Chrome y otras páginas protegidas del navegador no se pueden guardar con la extensión.",
        ],
        steps: [
          "Abra el sitio web.",
          "Seleccione el icono de Keepall en la barra de herramientas de Chrome.",
          "Espere la confirmación de guardado.",
          "Abra Keepall en el mismo perfil de Chrome.",
        ],
        visual: { kind: "video", src: "/marketing/capture-page-demo", poster: capturePagePoster.src, caption: "Haga clic en el icono de la extensión y espere la confirmación de guardado." },
      },
      {
        id: "right-click",
        title: "Guardar un enlace, una imagen o texto seleccionado",
        paragraphs: [
          "Guardar en Keepall usa el contenido que está bajo el puntero. Un enlace guarda su destino. Una imagen guarda su archivo y su dirección de origen.",
          "El texto seleccionado se convierte en una nota del enlace de origen. Chrome puede pedir acceso al sitio web antes de descargar una imagen.",
        ],
        steps: [
          "Para un enlace o una imagen, haga clic derecho encima.",
          "Para texto, seleccione el fragmento antes de hacer clic derecho.",
          "Seleccione Guardar en Keepall.",
          "Espere la confirmación de guardado.",
        ],
        visual: { kind: "video", src: "/marketing/capture-text-demo", poster: captureTextPoster.src, caption: "Seleccione texto, haga clic derecho y elija Guardar en Keepall." },
        note: "Si el enlace de origen ya existe, el texto seleccionado se añade a su nota. Un fragmento completo idéntico no se añade dos veces. Una imagen con enlace se guarda como imagen.",
      },
      {
        id: "add-details",
        title: "Añadir datos antes de guardar",
        paragraphs: [
          "El panel de guardado acepta un título, una nota personal, una colección y etiquetas. Las notas pueden usar texto sin formato o Markdown.",
          "Ver todas las colecciones y Ver todas las etiquetas buscan en las listas completas. El panel también puede crear colecciones y etiquetas. Con un enlace existente, Guardar actualiza sus datos.",
          "Al cerrar el panel, su borrador se conserva en esa pestaña. Descartar el borrador lo elimina. Recargar la página o cerrar la pestaña también lo elimina.",
          "Las notas con imágenes locales adjuntas necesitan el editor de Keepall.",
        ],
        steps: [
          "Pulse Alt + K en Windows o Linux, u Option + K en Mac.",
          "Cambie el título o la nota si lo necesita.",
          "Para notas con formato, active Markdown.",
          "Elija una colección o etiquetas si las necesita.",
          "Seleccione Guardar.",
          "Espere la confirmación de guardado.",
        ],
        visual: { kind: "video", src: "/marketing/capture-notes-demo", poster: captureNotesPoster.src, caption: "Abra el panel de guardado de la extensión con Alt + K para añadir una nota." },
      },
      {
        id: "local-files",
        title: "Guardar archivos de su computadora",
        paragraphs: [
          "Añadir archivos selecciona imágenes, videos MP4 o WebM, PDF, texto y Markdown. Se guardan como elementos propios de la biblioteca, no como adjuntos de la página actual.",
          "Puede pegar una imagen en el panel. Los archivos de tipos distintos se guardan por separado. El progreso muestra qué archivos se guardaron, con opciones para reintentar y cancelar.",
          "Importación en lote abre el cuadro de importación de Keepall y conserva el borrador de la extensión.",
        ],
        steps: [
          "Pulse Alt + K en Windows o Linux, u Option + K en Mac.",
          "Seleccione Añadir archivos o pegue una imagen.",
          "Revise los archivos.",
          "Seleccione Guardar.",
        ],
        note: "No se admite descargar archivos PDF o de video con el clic derecho. Use Añadir archivos para los documentos y videos locales.",
      },
      {
        id: "after-saving",
        title: "Abrir, organizar o deshacer un guardado",
        paragraphs: [
          "La confirmación de guardado tiene las acciones Abrir en Keepall y Organizar. Organizar asigna una colección.",
          "Deshacer aparece un momento con un elemento nuevo. No puede quitar un elemento que haya editado, organizado o fijado después.",
        ],
        steps: [
          "Para quitar un elemento cuando la confirmación ya se cerró, seleccione Mover a la papelera en Keepall.",
        ],
        visual: { kind: "video", src: "/marketing/capture-organize-demo", poster: captureOrganizePoster.src, caption: "Elija Organizar en la confirmación de guardado para escoger una colección." },
      },
      {
        id: "image-access",
        title: "Permitir la descarga de imágenes",
        paragraphs: [
          "Una imagen puede venir de un sitio web distinto del de su página. Chrome puede pedir acceso a ese servidor de imágenes antes de que Keepall la descargue.",
          "La opción recomendada es dar acceso a un solo sitio web. Acceso a imágenes, en Opciones, también ofrece el acceso opcional a todos los sitios web.",
          "El mensaje de permisos de Chrome describe el acceso que concede. La sección Acceso a imágenes enlaza con los controles de Chrome para cambiar el acceso.",
          "Las imágenes compatibles son PNG, JPEG, GIF, WebP y AVIF, de hasta 20 MiB cada una. Un sitio web puede bloquear igualmente una descarga.",
        ],
        steps: [
          "Si Chrome pide acceso, lea la dirección del sitio web y el mensaje de permisos.",
          "Para descargar la imagen, seleccione Permitir.",
          "Para gestionar el acceso a imágenes, haga clic derecho en el icono de Keepall en la barra de herramientas.",
          "Seleccione Opciones.",
          "Seleccione Acceso a imágenes.",
        ],
        images: [
          { src: "/help/permission-one-website.png", width: 669, height: 318, alt: "Chrome pide leer y cambiar datos en pbs.twimg.com, con los botones Permitir y Denegar.", caption: "Recomendado: permita el sitio web que aloja la imagen. La dirección del sitio web dependerá de la imagen que guarde." },
          { src: "/help/permission-all-websites.png", width: 672, height: 306, alt: "Chrome pide leer y cambiar datos en todos los sitios web, con los botones Permitir y Denegar.", caption: "Opcional: acceso a todos los sitios web. Este permiso más amplio está disponible en Opciones; no hace falta para empezar a usar Keepall." },
        ],
        links: [{ label: "Leer los detalles de privacidad de la extensión", href: "/extension-privacy" }],
      },
      {
        id: "find-saves",
        title: "Encontrar lo guardado con la extensión",
        paragraphs: [
          "Normalmente la extensión guarda en www.keepall.app, en el mismo perfil de Chrome. Los perfiles, como Personal y Trabajo, tienen bibliotecas separadas.",
          "Haga clic derecho en el icono de la extensión y elija Abrir la biblioteca de Keepall. Pasa a una pestaña de la biblioteca ya abierta o abre una nueva.",
          "Comprobar la conexión prueba si la extensión puede llegar a la biblioteca elegida. No sincroniza bibliotecas.",
        ],
        steps: [
          "Para abrir la biblioteca sin capturar la página, haga clic derecho en el icono de la extensión.",
          "Seleccione Abrir la biblioteca de Keepall.",
          "Abra Keepall en el perfil de Chrome que usó para guardar.",
          "Para comprobar el destino, haga clic derecho en el icono de la extensión.",
          "Seleccione Opciones.",
          "Seleccione General.",
          "Seleccione Comprobar la conexión.",
        ],
      },
      {
        id: "troubleshooting",
        title: "Resolver un guardado o un atajo que falla",
        paragraphs: [
          "Otra extensión puede usar el mismo atajo. Chrome gestiona los atajos de las extensiones aparte de los atajos de la app.",
          "Un elemento que falta puede estar en otra dirección de biblioteca o en otro perfil de Chrome. Los enlaces nuevos suelen aparecer en Sin clasificar.",
          "Las descargas de imágenes necesitan el permiso correcto del sitio web y un archivo compatible dentro del límite de tamaño.",
        ],
        steps: [
          "Si el atajo falla, abra Opciones.",
          "Seleccione Guardado.",
          "Seleccione Cambiar el atajo.",
          "Asigne un atajo disponible en Chrome.",
          "Si el guardado falla, abra Keepall con conexión.",
          "En las Opciones de la extensión, seleccione General.",
          "Seleccione Comprobar la conexión.",
          "Si aparece Restaurar el acceso a la biblioteca, selecciónelo.",
          "Vuelva a intentar el guardado.",
        ],
        links: [{ label: "Pedir ayuda con un problema", href: "/contact" }],
      },
    ],
    action: { label: "Abrir su biblioteca", href: "/" },
  },
  {
    slug: "install-keepall", category: "Instalación", title: "Abrir Keepall como una app",
    summary: "Añada Keepall a su computadora o teléfono y abra su biblioteca desde su propio icono.", minutes: "2 min de lectura",
    sections: [
      {
        id: "choose",
        title: "Elegir la app o la extensión",
        paragraphs: [
          "Instalar Keepall añade un icono para la biblioteca. Keepall Capture es una extensión de Chrome aparte para guardar contenido de sitios web en una computadora.",
          "Puede usar la app, la extensión, ambas o solo el sitio web.",
        ],
        links: [{ label: "¿Busca la extensión de Chrome?", href: "/help/chrome-capture#install" }],
      },
      {
        id: "computer",
        title: "Instalar con Chrome en una computadora",
        paragraphs: [
          "Si no aparece el icono de instalación, el menú de Chrome tiene Transmitir, guardar y compartir y, dentro, Instalar página como aplicación.",
        ],
        steps: [
          "Abra www.keepall.app en el perfil de Chrome que usa para la biblioteca.",
          "Seleccione el icono de instalación de la barra de direcciones, o Instalar página como aplicación en el menú.",
          "Confirme la instalación.",
          "Abra Keepall desde su nuevo icono.",
        ],
        visual: { kind: "install", platform: "computer" },
        links: [{ label: "Guía de instalación de Chrome en computadoras", href: "https://support.google.com/chrome/answer/9658361?hl=es&co=GENIE.Platform%3DDesktop" }],
      },
      {
        id: "android",
        title: "Instalar con Chrome en Android",
        paragraphs: [
          "Los nombres del menú dependen de la versión de Chrome. Otras opciones son Añadir a pantalla de inicio e Instalar aplicación.",
        ],
        steps: [
          "Abra www.keepall.app en Chrome.",
          "Abra el menú de Chrome.",
          "Seleccione Instalar y crear acceso directo.",
          "Seleccione Instalar.",
          "Complete los pasos de instalación.",
          "Abra Keepall desde su nuevo icono.",
        ],
        visual: { kind: "install", platform: "android" },
        links: [{ label: "Guía de instalación de Chrome en Android", href: "https://support.google.com/chrome/answer/9658361?hl=es&co=GENIE.Platform%3DAndroid" }],
      },
      {
        id: "iphone",
        title: "Instalar con Safari en iPhone o iPad",
        paragraphs: [
          "La app de la pantalla de inicio tiene una biblioteca distinta de la de Safari. La instalación no copia lo que ya guardó.",
          "Para lo que ya guardó, exportar una copia de seguridad desde Safari permite trasladar la biblioteca a la app de la pantalla de inicio.",
        ],
        steps: [
          "Antes de guardar elementos, abra www.keepall.app en Safari.",
          "Abra Compartir desde la barra de herramientas o el menú de la página.",
          "Seleccione Añadir a pantalla de inicio.",
          "Si aparece Abrir como app web, actívelo.",
          "Seleccione Añadir.",
          "Abra Keepall desde su icono en la pantalla de inicio.",
        ],
        visual: { kind: "install", platform: "iphone" },
        links: [{ label: "Guía de Apple sobre la pantalla de inicio", href: "https://support.apple.com/guide/iphone/bookmark-a-website-iph42ab2f3a7/ios" }],
      },
      {
        id: "existing-library",
        title: "Trasladar una biblioteca existente",
        paragraphs: [
          "Cada navegador, perfil, dispositivo o dirección de sitio tiene su propia biblioteca. La app de la pantalla de inicio de iPhone y iPad también tiene un almacenamiento distinto del de Safari.",
          "La instalación no sincroniza bibliotecas. Importar una copia de seguridad traslada una copia una sola vez.",
        ],
        steps: [
          "Antes de cambiar, exporte una copia de seguridad de la biblioteca que tiene lo que guardó.",
          "Si la app nueva tiene la biblioteca vacía, importe esa copia de seguridad.",
          "Revise los elementos importados antes de eliminar la copia original.",
        ],
        visual: { kind: "transfer" },
        links: [{ label: "Hacer una copia de seguridad y trasladar su biblioteca", href: "/help/storage-and-backups" }, { label: "Ver qué funciona sin conexión", href: "/help/offline" }],
      },
    ],
    action: { label: "Abrir Keepall", href: "/" },
  },
  {
    slug: "collections-and-tags", category: "Organizar", title: "Organizar con colecciones y etiquetas",
    summary: "Agrupe elementos con colecciones y etiquetas. Fije elementos y restaure lo guardado desde la papelera.", minutes: "3 min de lectura",
    sections: [
      {
        id: "collections",
        title: "Asignar una colección",
        paragraphs: [
          "Una colección agrupa elementos relacionados, como recetas o la investigación de un proyecto. Los elementos sin colección aparecen en Sin clasificar y se quedan ahí hasta que los organice.",
          "Puede asignar una colección al guardar o más tarde. Arrastrar elementos de la biblioteca hasta una colección de la barra lateral también los mueve.",
        ],
        steps: [
          "En Guardar elemento, escriba un nombre en Colección.",
          "Seleccione Crear colección.",
          "Seleccione Guardar.",
        ],
        visual: { kind: "video", src: "/marketing/collections-demo", poster: collectionImage.src, caption: "Elija una colección en la barra lateral para ver sus elementos." },
      },
      {
        id: "overviews",
        title: "Recorrer las colecciones",
        paragraphs: [
          "Todas las colecciones muestra vistas previas de las carpetas. Su búsqueda encuentra nombres de colecciones. La cuadrícula y la lista cambian cómo aparecen las carpetas.",
          "Si selecciona varias colecciones, puede eliminarlas a la vez. La confirmación muestra qué pasa con sus elementos y adónde irán.",
        ],
        steps: [
          "Seleccione Todas las colecciones en la barra lateral.",
          "Abra una carpeta para ver sus elementos.",
          "Antes de eliminar colecciones, revise la confirmación y las opciones de destino.",
        ],
        visual: { kind: "image", src: collectionsOverviewImage.src, width: 2880, height: 1720, alt: "Vista general de las colecciones de Keepall con vistas previas visuales de las carpetas", caption: "Todas las colecciones muestra vistas previas de las carpetas. Abra una carpeta para ver sus elementos." },
      },
      {
        id: "unsorted-review",
        title: "Revisar Sin clasificar",
        paragraphs: [
          "Revisar Sin clasificar incluye todos los elementos sin colección. La búsqueda y los filtros de tipo de la biblioteca no limitan esta revisión.",
          "Aplicar cambios guarda la colección y pasa al siguiente elemento. Las etiquetas se aplican de inmediato y no sacan el elemento de Sin clasificar.",
          "Atrás y Siguiente recorren los elementos sin asignar una colección. Eliminar abre la confirmación para mover a la papelera y avanza después de confirmar.",
          "Deshacer revierte el último cambio de colección, etiqueta o papelera y vuelve a ese elemento. Atrás y Siguiente no añaden nada que deshacer.",
          "Deshacer sigue disponible hasta que se cierra la revisión, incluso después del último elemento. Tab pasa de un control a otro. Esc cierra la revisión.",
        ],
        steps: [
          "Abra Sin clasificar.",
          "Seleccione Revisar Sin clasificar.",
          "Elija o cree una colección.",
          "Seleccione Aplicar cambios.",
        ],
      },
      {
        id: "tags",
        title: "Añadir etiquetas",
        paragraphs: [
          "Las etiquetas pueden conectar elementos de colecciones distintas. Un elemento puede tener varias etiquetas. Las etiquetas se pueden crear al guardar u organizar un elemento.",
        ],
        steps: [
          "Abra el menú del elemento.",
          "Seleccione Etiquetas.",
          "Busque o cree una etiqueta.",
          "Aplique o quite la etiqueta según lo necesite.",
          "Para ver los elementos que la tienen, seleccione la etiqueta en la barra lateral.",
        ],
        visual: { kind: "video", src: "/marketing/tags-demo", poster: tagsImage.src, caption: "Añada una etiqueta desde el menú de un elemento y luego filtre la biblioteca por esa etiqueta." },
      },
      {
        id: "tag-overview",
        title: "Recorrer las etiquetas",
        paragraphs: [
          "Todas las etiquetas muestra vistas previas y el número de elementos. Su búsqueda encuentra nombres de etiquetas. La cuadrícula y la lista cambian cómo aparecen las etiquetas.",
          "Eliminar una etiqueta la quita de los elementos. No elimina los elementos.",
        ],
        steps: [
          "Seleccione Todas las etiquetas en la barra lateral.",
          "Seleccione una etiqueta para ver los elementos que la tienen.",
        ],
        visual: { kind: "image", src: tagsOverviewImage.src, width: 2880, height: 1720, alt: "Vista general de las etiquetas de Keepall con vistas previas y el número de elementos de favorites, inspiration y someday", caption: "Todas las etiquetas muestra cada etiqueta con una vista previa y su número de elementos." },
      },
      {
        id: "app-shortcuts",
        title: "Cambiar los atajos de la app",
        paragraphs: [
          "Los atajos predeterminados son Alt + K para Guardar elemento y Alt + G para cuadrícula o lista. En Mac, use Option en lugar de Alt.",
          "El atajo predeterminado de Buscar es /. El de Vista previa de los resultados es Espacio. Las teclas asignadas aparecen junto a las acciones o en las descripciones emergentes.",
          "Un atajo puede usar una letra, un número, un signo de puntuación o una tecla de función. Las teclas modificadoras opcionales son Ctrl, Mayús, Alt, Cmd y Windows.",
          "La tecla / puede ser la del teclado principal o la del teclado numérico. Keepall rechaza las asignaciones duplicadas. Los navegadores y los sistemas operativos pueden reservar algunos atajos.",
          "En el grabador, Esc cancela, Tab mueve el foco e Intro confirma. Cancelar también descarta un cambio. Restablecer los valores predeterminados recupera todas las asignaciones originales.",
          "Los atajos de la app se pausan en los campos de texto, los editores y los cuadros de diálogo. Las preferencias se quedan en este dispositivo y en las copias de seguridad. Reemplazar restaura las asignaciones de la copia de seguridad. Combinar conserva las asignaciones actuales.",
          "La extensión de Chrome tiene su propia configuración de atajos.",
        ],
        steps: [
          "Abra Configuración.",
          "Seleccione General.",
          "Busque Atajos de la app.",
          "Seleccione Cambiar junto a la acción.",
          "Pulse las teclas del atajo a la vez, o seleccione Usar el predeterminado.",
          "Revise el atajo que aparece.",
          "Seleccione Confirmar el atajo.",
        ],
        links: [{ label: "Configuración de los atajos de la app", href: "/settings#keyboard-shortcuts-heading" }],
      },
      {
        id: "pins",
        title: "Fijar elementos y colecciones",
        paragraphs: [
          "Las colecciones fijadas aparecen en la barra lateral en un orden que puede ajustar. Los elementos fijados aparecen primero dentro de su colección.",
          "Los controles de selección pueden mover varios elementos, cambiar sus etiquetas o moverlos a la papelera.",
        ],
        steps: [
          "Antes de mover los elementos seleccionados a la papelera, revise la confirmación.",
        ],
      },
      {
        id: "search",
        title: "Buscar elementos guardados",
        paragraphs: [
          "La búsqueda de la biblioteca incluye títulos, notas, etiquetas, artículos guardados, el contenido de los documentos y el texto reconocido en imágenes.",
          "La colección, la etiqueta y el tipo de elemento actuales limitan la búsqueda. Todas las colecciones y Todas las etiquetas buscan nombres en lugar del contenido de los elementos.",
        ],
        links: [{ label: "Seguir la guía de búsqueda", href: "/help/search" }],
      },
      {
        id: "trash",
        title: "Restaurar elementos de la papelera",
        paragraphs: [
          "Mover a la papelera pide confirmación. Quita el elemento de los resultados normales de la biblioteca. Deshacer lo restaura después del movimiento.",
          "La papelera tiene su propia búsqueda. Restaurar la selección puede restaurar varios elementos seleccionados.",
          "Eliminar definitivamente quita un elemento después de confirmar. Vaciar la papelera quita todos los elementos de la papelera después de confirmar. Después, recuperarlos requiere una copia de seguridad que los contenga.",
        ],
        steps: [
          "Abra la papelera en la barra lateral.",
          "Busque el elemento.",
          "Seleccione Restaurar en su menú.",
          "Antes de eliminar elementos definitivamente, exporte una copia de seguridad si podría volver a necesitarlos.",
        ],
        links: [{ label: "Descargar una copia de seguridad", href: "/help/storage-and-backups#download" }],
      },
    ],
    action: { label: "Recorrer su biblioteca", href: "/" },
  },
  {
    slug: "images-and-videos", category: "Medios", title: "Guardar imágenes y videos",
    summary: "Pegue imágenes, cree una galería y conserve archivos de video de su dispositivo.", minutes: "4 min de lectura",
    sections: [
      {
        id: "images",
        title: "Guardar imágenes",
        paragraphs: [
          "Los formatos compatibles son PNG, JPEG, GIF, WebP y AVIF. Cada imagen puede ocupar hasta 20 MiB.",
          "El título, la nota y la dirección de origen son opcionales. Los formatos no compatibles o los archivos más grandes necesitan una conversión o una copia más pequeña.",
        ],
        steps: [
          "Abra Guardar elemento.",
          "Seleccione Añadir archivos o pegue una imagen con Ctrl + V o Cmd + V.",
          "Seleccione los archivos de imagen si es necesario.",
          "Añada datos si los necesita.",
          "Seleccione Guardar.",
        ],
        visual: { kind: "video", src: "/marketing/capture-image-demo", poster: captureImagePoster.src, caption: "Con la extensión, haga clic derecho en una imagen y elija Guardar en Keepall." },
        links: [{ label: "Guardar imágenes directamente desde sitios web", href: "/help/chrome-capture#right-click" }],
      },
      {
        id: "gallery",
        title: "Recorrer una galería de imágenes",
        paragraphs: [
          "Un elemento de imagen puede contener varias imágenes. La primera imagen es su portada. El elemento completo tiene controles para añadir, reemplazar o quitar imágenes.",
          "Desplazamiento muestra la galería en vertical. Diapositivas muestra una imagen cada vez. Al cambiar de vista se conserva su posición.",
          "El visor en pantalla completa tiene zoom y navegación por la galería. Al cerrarlo vuelve a los datos del elemento.",
        ],
        steps: [
          "Abra el elemento de imagen.",
          "Seleccione Desplazamiento o Diapositivas.",
          "Para abrir el visor en pantalla completa, seleccione la imagen grande.",
        ],
      },
      {
        id: "palette",
        title: "Extraer y copiar colores",
        paragraphs: [
          "Extraer paleta toma hasta seis colores en su dispositivo. La tarjeta Paleta aparece debajo de su imagen y antes de las notas personales.",
          "Una muestra de color copia su código hexadecimal. Una marca de verificación confirma la copia. Su menú puede copiar el código o buscar colores parecidos.",
          "La tarjeta Paleta se puede contraer o expandir. Actualizar paleta repite el análisis. Cancelar lo detiene. Reintentar paleta repite un análisis fallido.",
          "El análisis acepta imágenes de hasta 32 megapíxeles. El límite para guardar, aparte, es de 20 MiB.",
          "La búsqueda por color acepta color:red o color:#FF0000. Las palabras pueden afinar los resultados, como color:red recibo. Solo coinciden las imágenes con una paleta extraída.",
        ],
        steps: [
          "Abra el menú de la imagen guardada.",
          "Seleccione Extraer paleta.",
          "Para copiar un código hexadecimal, seleccione una muestra.",
          "Para abrir el menú de la muestra con el puntero, haga clic derecho en ella.",
          "Con el teclado, enfoque la muestra.",
          "Pulse Mayús + F10.",
          "Seleccione Buscar colores parecidos en la biblioteca.",
        ],
        visual: { kind: "image", src: imageToolsImage.src, width: imageToolsImage.width, height: imageToolsImage.height, alt: "Una imagen guardada con las tarjetas Paleta extraída y Texto de la captura reconocido", caption: "Los resultados de Paleta y Texto de la captura se quedan junto a su imagen original." },
        links: [{ label: "Buscar por color y palabras", href: "/help/search#colors" }],
      },
      {
        id: "image-text",
        title: "Leer y buscar el texto de las imágenes",
        paragraphs: [
          "Leer texto reconoce texto en inglés en las imágenes guardadas. La tarjeta Texto de la captura aparece debajo de su imagen y antes de las notas personales.",
          "Durante el reconocimiento se muestra el progreso. Cancelar lo detiene. Reintentar la lectura del texto repite un intento fallido. Volver a leer el texto reemplaza los resultados anteriores.",
          "El botón de copiar copia el resultado y muestra una marca de verificación. La tarjeta Texto de la captura se puede contraer o expandir. El reconocimiento puede cometer errores.",
          "Cada imagen de una galería tiene su propia paleta y su propio texto reconocido. Reemplazar o quitar una imagen elimina su análisis. Las copias de seguridad incluyen estos resultados.",
          "El reconocimiento se ejecuta en su dispositivo sin subir imágenes. El primer uso descarga el motor y los datos de inglés desde los archivos de Keepall, así que necesita conexión.",
          "Después, el reconocimiento sin conexión necesita todos los archivos del motor y la app en caché. Si faltan archivos, se necesita conexión a internet. Los resultados existentes se pueden leer y buscar localmente.",
          "Leer texto no reconoce páginas escaneadas de PDF ni transcribe videos. El análisis acepta imágenes de hasta 32 megapíxeles. El límite para guardar es de 20 MiB.",
        ],
        steps: [
          "Abra el menú de la imagen guardada.",
          "Seleccione Leer texto.",
          "Espere a que termine el reconocimiento.",
          "Compare el resultado con la imagen.",
          "Para encontrar la imagen más tarde, busque palabras del resultado revisado.",
        ],
      },
      {
        id: "videos",
        title: "Guardar un archivo de video",
        paragraphs: [
          "Los archivos compatibles son MP4 y WebM, de hasta 100 MiB cada uno. La reproducción necesita un navegador compatible con el códec del archivo.",
          "Un enlace a un sitio web de videos solo guarda la dirección. No descarga el video ni crea una transcripción.",
        ],
        steps: [
          "Abra Guardar elemento.",
          "Seleccione Añadir archivos.",
          "Seleccione el archivo de video.",
          "Añada un título o una nota si los necesita.",
          "Seleccione Guardar.",
          "Abra el elemento guardado para reproducirlo.",
        ],
        visual: { kind: "image", src: videoImage.src, width: videoImage.width, height: videoImage.height, alt: "Un video guardado localmente con los controles de reproducción del navegador y una nota personal", caption: "Los archivos de video locales se reproducen dentro de Keepall si el navegador es compatible con su códec." },
      },
      {
        id: "media-backup",
        title: "Hacer copias de seguridad de imágenes y videos",
        paragraphs: [
          "Las copias de seguridad ZIP de Keepall incluyen los archivos de imagen y video guardados. Si no, la biblioteca depende del almacenamiento del navegador actual.",
        ],
        steps: [
          "Exporte una copia de seguridad antes de borrar los datos del sitio o cambiar de dispositivo.",
        ],
        visual: { kind: "image", src: backupSettingsImage.src, width: 1552, height: 1064, alt: "Configuración de copias de seguridad con los botones Exportar copia de seguridad e Importar copia de seguridad", caption: "Exportar copia de seguridad incluye los archivos de imagen y video guardados en su biblioteca." },
        links: [{ label: "Importar archivos o una carpeta", href: "/help/import#images" }, { label: "Descargar una copia de seguridad de la biblioteca", href: "/help/storage-and-backups#download" }],
      },
    ],
    action: { label: "Abrir su biblioteca", href: "/" },
  },
  {
    slug: "import", category: "Traer lo guardado", title: "Importar archivos y marcadores",
    summary: "Importe documentos, marcadores del navegador, imágenes o una copia de seguridad de Keepall.", minutes: "3 min de lectura",
    sections: [
      {
        id: "documents",
        title: "Importar documentos",
        paragraphs: [
          "Añadir archivos, en Guardar elemento, importa archivos PDF, de texto UTF-8 y Markdown. La importación en lote acepta varios archivos o una carpeta.",
          "El filtro Notas incluye el texto y el Markdown importados. El filtro Documentos incluye todos los tipos de documento importados.",
          "Los límites de los PDF son 50 MiB y 1000 páginas. Los de TXT y Markdown, 10 MiB cada uno. Los PDF escaneados se pueden ver, pero no tienen reconocimiento de texto en imágenes.",
        ],
        links: [{ label: "Leer PDF, Markdown y archivos de texto", href: "/help/documents" }],
      },
      {
        id: "bookmarks",
        title: "Importar marcadores del navegador",
        paragraphs: [
          "Las exportaciones de marcadores del navegador usan HTML. Las copias de seguridad de Keepall usan otro formato.",
          "La opción Carpeta del navegador → solo Sin clasificar cambia la colección de los enlaces existentes que no tienen colección. Mantener las colecciones de Keepall conserva la colección de cada enlace existente.",
          "Prevalecen las carpetas del navegador asigna las carpetas del navegador incluso a los enlaces existentes que ya tienen colección. Los enlaces nuevos usan su carpeta del navegador. Las etiquetas del navegador siempre se añaden.",
        ],
        steps: [
          "Exporte los marcadores como HTML desde el administrador de marcadores de su navegador.",
          "Abra Guardar elemento.",
          "Seleccione Importación en lote.",
          "Seleccione Importar marcadores del navegador.",
          "Seleccione el archivo HTML exportado.",
          "Elija la regla de colecciones.",
          "Seleccione Importar marcadores.",
          "Revise los totales de añadidos, combinados y omitidos.",
          "Seleccione Listo.",
        ],
        visual: { kind: "image", src: bookmarkImportImage.src, width: 960, height: 1116, alt: "Cuadro de importación de marcadores con sus tres opciones para actualizar las colecciones existentes", caption: "Elija qué colección prevalece cuando el enlace de un marcador ya está en Keepall." },
      },
      {
        id: "images",
        title: "Importar archivos o una carpeta",
        paragraphs: [
          "La importación en lote lee las carpetas anidadas. Varias imágenes se pueden guardar como Un solo elemento de imagen o como Elementos de imagen separados.",
          "Un solo elemento de imagen crea una galería y acepta un pie de imagen. Los documentos, los videos y las mezclas de tipos de archivo siempre se guardan por separado. Los documentos HTML no son compatibles.",
          "Las carpetas usan su nombre como colección, salvo que ya haya una colección elegida. Sin clasificar quita esa asignación. Añadir archivos puede sumar archivos al panel de importación abierto.",
          "Cancelar antes de Guardar deja la biblioteca sin cambios. Reintentar los archivos con error conserva los elementos que ya se guardaron.",
        ],
        steps: [
          "Abra Guardar elemento.",
          "Seleccione Importación en lote.",
          "Seleccione Importar archivos o Importar carpeta.",
          "Seleccione los archivos o la carpeta.",
          "Con varias imágenes, elija Un solo elemento de imagen o Elementos de imagen separados.",
          "Elija etiquetas y una colección si las necesita.",
          "Seleccione Guardar.",
          "Si algunos archivos fallan, seleccione Reintentar los archivos con error.",
        ],
        visual: { kind: "image", src: bulkImportImage.src, width: 960, height: 792, alt: "Cuadro de importación en lote con Importar archivos, Importar carpeta e Importar marcadores del navegador", caption: "Abra Guardar elemento y luego Importación en lote. Los archivos de copia de seguridad se importan en Configuración." },
      },
      {
        id: "backup",
        title: "Importar una copia de seguridad de Keepall",
        paragraphs: [
          "Las copias de seguridad compatibles son .keepall.zip y los archivos JSON antiguos de Keepall. Keepall revisa el archivo completo antes de mostrar una comparación con la biblioteca actual.",
          "La comparación incluye la fecha de la copia de seguridad, los elementos, la papelera, las etiquetas, las colecciones y los medios.",
          "Combinar añade los elementos que faltan. Los elementos coincidentes pueden adoptar los datos guardados más recientes. Las etiquetas se combinan. Reemplazar la biblioteca elimina los datos actuales, incluida la papelera, después de una confirmación aparte.",
          "Al combinar, el texto que editaste en un solo dispositivo reemplaza el texto anterior, incluido lo que borraste. Si editaste la misma nota en los dos dispositivos, la nota conserva las dos versiones, una debajo de la otra, y puedes borrar la parte que no necesites. Un documento cuyo archivo cambió en los dos dispositivos se convierte en dos elementos. Se conservan las imágenes de ambos lados.",
          "La primera vez que combines después de actualizar Keepall, un texto editado antes de la actualización puede conservar las dos versiones.",
          "Reemplazar restaura los atajos de la app de la copia de seguridad. Combinar conserva los atajos actuales.",
        ],
        steps: [
          "Exporte una copia de seguridad de la biblioteca actual antes de reemplazarla.",
          "Abra Configuración.",
          "Seleccione Almacenamiento y copias de seguridad.",
          "Seleccione Importar copia de seguridad.",
          "Seleccione el archivo de la copia de seguridad.",
          "Revise la comparación.",
          "Seleccione Combinar o Reemplazar la biblioteca.",
          "Si va a reemplazar, revise la confirmación aparte antes de continuar.",
          "Revise las notas y los medios importados antes de eliminar la copia original.",
        ],
        visual: { kind: "transfer" },
        links: [{ label: "Entender el almacenamiento y las copias de seguridad", href: "/help/storage-and-backups" }],
      },
    ],
    action: { label: "Abrir su biblioteca", href: "/" },
  },
  {
    slug: "storage-and-backups", category: "Sus datos", title: "Entender el almacenamiento y las copias de seguridad",
    summary: "Revise el almacenamiento local, exporte copias de seguridad y traslade su biblioteca.", minutes: "3 min de lectura",
    sections: [
      {
        id: "storage",
        title: "Dónde se guarda la biblioteca",
        paragraphs: [
          "Keepall guarda la biblioteca en IndexedDB, una base de datos del navegador en este dispositivo. Incluye enlaces, notas, artículos, archivos, colecciones y etiquetas.",
          "No necesita cuenta. Cada navegador, perfil, dispositivo y dirección de sitio tiene una biblioteca separada. No hay sincronización automática en la nube.",
          "Borrar los datos del sitio puede eliminar la biblioteca. Una limpieza del navegador o del dispositivo también puede quitarla. Una copia de seguridad aparte le da una copia de recuperación.",
        ],
      },
      {
        id: "download",
        title: "Exportar una copia de seguridad",
        paragraphs: [
          "Una copia de seguridad .keepall.zip incluye los datos de la biblioteca, los artículos, las imágenes, los videos y los documentos, incluidos los elementos de la papelera.",
          "Keepall no cifra las copias de seguridad ni las protege con contraseña. Cualquiera que tenga el archivo puede leer su contenido.",
          "Una copia en otro dispositivo o en un servicio de almacenamiento le protege si pierde este dispositivo.",
        ],
        steps: [
          "Después de añadir cosas importantes, abra Configuración.",
          "Seleccione Almacenamiento y copias de seguridad.",
          "Busque Copia de seguridad.",
          "Seleccione Exportar copia de seguridad.",
          "Guarde el archivo descargado en otro lugar.",
          "Antes de borrar los datos del navegador, restablecer un dispositivo o cambiar de navegador, exporte otra copia de seguridad.",
        ],
        visual: { kind: "image", src: backupSettingsImage.src, width: 1552, height: 1064, alt: "Configuración de copias de seguridad de Keepall con Exportar copia de seguridad e Importar copia de seguridad", caption: "Elija Exportar copia de seguridad para descargar su biblioteca." },
        links: [{ label: "Abrir la configuración de copias de seguridad", href: "/settings#backup-heading" }],
      },
      {
        id: "automatic",
        title: "Configurar las copias de seguridad en carpeta",
        paragraphs: [
          "Las copias de seguridad en carpeta necesitan un navegador compatible y permiso de lectura y escritura. En otros navegadores puede usar Exportar copia de seguridad.",
          "Keepall guarda la primera copia de seguridad de inmediato. El navegador puede recordar el acceso a la carpeta para próximas visitas y actualizaciones de la app.",
          "Mientras Keepall está abierto, los datos que cambian se guardan aproximadamente cada 30 minutos. Las pestañas inactivas o la suspensión del dispositivo pueden retrasar una copia. Si no hay cambios, no se crea ningún archivo.",
          "Las comprobaciones en segundo plano no piden permiso. Volver a conectar la carpeta restaura el acceso perdido. Si un guardado falla, se conservan las copias completadas y se vuelve a intentar a los 30 minutos.",
          "Hacer copia ahora inicia una copia de seguridad manualmente. Keepall conserva en la carpeta elegida las tres copias verificadas más recientes de esta biblioteca.",
          "Si una biblioteca con copias de seguridad se queda vacía, las copias y la limpieza se pausan para conservar las copias de recuperación. Añadir un elemento o importar una copia de seguridad las reanuda.",
          "Desactivar las copias de seguridad en carpeta detiene los nuevos guardados y conserva los archivos completados. Importar copia de seguridad restaura un archivo guardado. Borrar los datos del sitio también quita la conexión con la carpeta.",
          "Una carpeta en este dispositivo no le protege si pierde el dispositivo. Una copia aparte en otro lugar sí le da esa protección.",
        ],
        steps: [
          "Abra Configuración.",
          "Seleccione Almacenamiento y copias de seguridad.",
          "Seleccione Elegir la carpeta de copias de seguridad.",
          "Elija una carpeta vacía dedicada a las copias de seguridad de Keepall.",
          "Permita el acceso de lectura y escritura.",
          "Compruebe que la primera copia de seguridad termine.",
        ],
        links: [{ label: "Abrir la configuración de copias de seguridad", href: "/settings#backup-heading" }],
      },
      {
        id: "restore",
        title: "Restaurar o trasladar la biblioteca",
        paragraphs: [
          "Combinar añade los elementos que faltan y puede adoptar los datos más recientes en los elementos coincidentes. Las etiquetas se combinan. Reemplazar la biblioteca elimina los elementos actuales, incluida la papelera, después de confirmar.",
          "Importar una copia de seguridad traslada una copia una sola vez. No mantiene las bibliotecas sincronizadas.",
        ],
        steps: [
          "Abra Keepall en el navegador o la app de destino.",
          "Abra Configuración.",
          "Seleccione Almacenamiento y copias de seguridad.",
          "Seleccione Importar copia de seguridad.",
          "Seleccione el archivo de la copia de seguridad.",
          "Revise los datos del archivo y los totales de la biblioteca actual.",
          "Seleccione Combinar o Reemplazar la biblioteca.",
          "Revise los elementos restaurados antes de eliminar la copia original.",
        ],
        visual: { kind: "transfer" },
        links: [{ label: "Seguir la guía de importación", href: "/help/import#backup" }],
      },
      {
        id: "mobile",
        title: "Proteger el almacenamiento en el teléfono",
        paragraphs: [
          "Chrome en Android y Safari en los iPhone y iPad actuales admiten el almacenamiento local para Keepall. La capacidad depende del navegador y del espacio libre del dispositivo.",
          "La instalación no da almacenamiento ilimitado. Keepall pide protección contra la limpieza automática del navegador. El navegador decide si la concede.",
          "Instalar la app y usarla con regularidad puede ayudar a que el navegador conceda la protección. Sin protección, la falta de espacio puede provocar que se borren datos. Borrar los datos del sitio puede eliminar incluso las bibliotecas protegidas.",
          "En iPhone y iPad, la app de la pantalla de inicio tiene una biblioteca distinta de la de Safari. Exportar e importar una copia de seguridad traslada lo que ya guardó.",
        ],
        steps: [
          "Revise el estado de protección del almacenamiento en Configuración.",
          "En iPhone o iPad, instale Keepall antes de crear la biblioteca.",
          "Exporte una copia de seguridad después de añadir cosas importantes.",
          "Guarde una copia fuera de la app.",
          "Use una ventana normal del navegador para una biblioteca que quiera conservar.",
        ],
        links: [{ label: "Política de almacenamiento web de Apple", href: "https://webkit.org/blog/14403/updates-to-storage-policy/" }, { label: "Cómo protege Chrome el almacenamiento local", href: "https://web.dev/articles/persistent-storage" }, { label: "Separación del almacenamiento de la pantalla de inicio de Apple", href: "https://webkit.org/blog/14787/webkit-features-in-safari-17-2/#web-apps" }],
      },
      {
        id: "space",
        title: "Revisar el espacio de almacenamiento",
        paragraphs: [
          "Almacenamiento y copias de seguridad muestra el uso estimado del navegador, la cuota y la protección del almacenamiento. Estos valores pueden cambiar. La protección del almacenamiento no sustituye a una copia de seguridad.",
          "Las imágenes y los videos grandes ocupan más espacio.",
        ],
        steps: [
          "Abra Configuración.",
          "Seleccione Almacenamiento y copias de seguridad.",
          "Si el almacenamiento está lleno, exporte una copia de seguridad antes de quitar elementos.",
        ],
        visual: { kind: "image", src: storageSettingsImage.src, width: 1552, height: 1066, alt: "Configuración de almacenamiento de Keepall con el uso del almacenamiento del navegador y el estado de protección", caption: "Revise el estado de su almacenamiento en Configuración. Los valores de este ejemplo serán distintos de los suyos." },
      },
      {
        id: "previews",
        title: "Solicitudes a internet para las vistas previas",
        paragraphs: [
          "Para la vista previa de un enlace, Keepall puede enviar la URL guardada a su servicio de vistas previas. El servicio pide el sitio web y el servidor de imágenes.",
          "Estas solicitudes no incluyen notas personales, colecciones ni etiquetas.",
          "Si no hay una imagen de vista previa local, el icono de un enlace puede cargarse desde el servicio de favicons de Google. Ese servicio recibe el nombre de host del enlace.",
          "El icono también puede cargarse desde la dirección del favicon del sitio web. La captura de artículos envía su URL al servidor de Keepall para pedir la página pública y las imágenes compatibles.",
        ],
        links: [{ label: "Leer los detalles de privacidad de Keepall", href: "/privacy" }, { label: "Leer los detalles de privacidad de la extensión", href: "/extension-privacy" }],
      },
    ],
    action: { label: "Abrir Configuración", href: "/settings#storage" },
  },
  {
    slug: "offline", category: "Uso diario", title: "Usar Keepall sin conexión",
    summary: "Prepárese para leer sin conexión y compruebe qué acciones necesitan internet.", minutes: "2 min de lectura",
    sections: [
      {
        id: "prepare",
        title: "Prepararse para usarlo sin conexión",
        paragraphs: [
          "El acceso sin conexión necesita una copia de la app en caché. Una primera visita o una página que no esté en caché necesitan conexión a internet.",
          "La app en caché debe seguir en el mismo navegador o en la app instalada.",
        ],
        steps: [
          "Con conexión, abra la biblioteca.",
          "Si la biblioteca no se abre sin conexión, vuelva a conectarse a internet.",
          "Abra Keepall de nuevo.",
        ],
      },
      {
        id: "available",
        title: "Qué funciona sin conexión",
        paragraphs: [
          "Con la app en caché y los datos locales, puede recorrer y buscar lo que guardó. Las notas, los artículos guardados, los documentos, las imágenes y los videos locales siguen disponibles.",
          "También puede hacer cambios locales en la biblioteca. La disponibilidad depende de que el navegador conserve la app y los datos.",
        ],
        steps: [
          "Exporte copias de seguridad con regularidad.",
        ],
        visual: { kind: "offline" },
      },
      {
        id: "internet",
        title: "Qué necesita internet",
        paragraphs: [
          "Los sitios web originales suelen necesitar conexión a internet. Guardar solo una URL no guarda el texto de su artículo.",
          "La captura y la actualización de artículos, las vistas previas de enlaces nuevas y la descarga de imágenes de sitios web necesitan conexión a internet.",
          "Los guardados de la extensión necesitan acceso a los archivos de la app de Keepall en caché. Una confirmación de guardado verifica que la captura funcionó.",
        ],
        steps: [
          "Con conexión, seleccione Guardar para leer sin conexión en la página completa del enlace para guardar el texto del artículo.",
          "Si un guardado de la extensión falla sin conexión, vuelva a conectarse a internet.",
          "Vuelva a intentar el guardado.",
          "Espere la confirmación de guardado.",
        ],
      },
      {
        id: "updates",
        title: "Instalar una actualización de la app",
        paragraphs: [
          "Keepall muestra un aviso cuando hay una nueva versión de la app lista. Recargar actualiza la app. No hace una copia de seguridad de la biblioteca.",
        ],
        steps: [
          "Termine lo que esté editando.",
          "Guarde los cambios.",
          "Seleccione la acción Recargar en el aviso de actualización.",
        ],
        visual: { kind: "image", src: backupSettingsImage.src, width: 1552, height: 1064, alt: "Configuración de copias de seguridad de Keepall con Exportar copia de seguridad", caption: "Exporte una copia de seguridad mientras su biblioteca esté disponible. Guárdela fuera de la app." },
        links: [{ label: "Conservar una copia de seguridad de su biblioteca", href: "/help/storage-and-backups#download" }],
      },
    ],
    action: { label: "Abrir su biblioteca", href: "/" },
  },
  ...focusedGuides,
  agentsGuide,
];
