import pdfImage from "../../../../public/marketing/app-pdf-reader.webp";
import markdownImage from "../../../../public/marketing/app-markdown-document.webp";
import previewImage from "../../../../public/marketing/app-preview-document.webp";
import searchImage from "../../../../public/marketing/app-search-files.webp";
import noteImage from "../../../../public/help/note-editor.webp";
import type { Guide } from "./guides";

/** The focused guides in Spanish, guide for guide with ./focused-guides.ts. */
export const focusedGuides: Guide[] = [
  {
    slug: "search", category: "Encontrar lo guardado", title: "Buscar en su biblioteca",
    summary: "Encuentre palabras en notas, artículos guardados, documentos y en el texto reconocido de capturas de pantalla.", minutes: "3 min de lectura",
    sections: [
      {
        id: "words",
        title: "Buscar palabras y frases",
        paragraphs: [
          "La búsqueda incluye títulos, notas personales, pies de imagen, direcciones de origen, nombres de archivo, etiquetas y artículos guardados. También incluye el contenido de los documentos y el texto reconocido en imágenes.",
          "La búsqueda en PDF usa el texto seleccionable. Las imágenes de páginas escaneadas y el audio de los videos no se pueden buscar.",
          "Todas las palabras deben coincidir con el elemento, pero pueden aparecer en campos distintos. La búsqueda no distingue mayúsculas de minúsculas.",
          "Por ejemplo, receta cena puede coincidir con receta en un título y cena en una nota.",
          "Los fragmentos de los resultados indican de dónde viene la coincidencia, como Contenido del archivo, Mi nota, Artículo guardado o Texto de la imagen. Las palabras que coinciden aparecen resaltadas.",
          "Más relevantes coloca las coincidencias en el título por delante de las coincidencias en la dirección de origen.",
        ],
        steps: [
          "Escriba palabras en el cuadro de búsqueda de la biblioteca.",
          "Para una frase exacta, use comillas dobles, como \"plan del jardín\".",
          "Para ordenar las coincidencias por relevancia, elija Más relevantes en el menú de orden.",
        ],
        visual: { kind: "image", src: searchImage.src, width: searchImage.width, height: searchImage.height, alt: "Resultados de búsqueda de la biblioteca con contenido de archivos y texto reconocido en imágenes resaltados", caption: "Los fragmentos muestran dónde se encontró una palabra, incluso dentro de un archivo guardado." },
      },
      {
        id: "scope",
        title: "Comprobar dónde se busca",
        paragraphs: [
          "La búsqueda se mantiene dentro de los filtros actuales de colección, etiqueta y tipo de elemento. Borrar los filtros quita la consulta y los filtros de tipo y etiqueta. Conserva la colección actual, Sin clasificar, la papelera o la vista general.",
          "Buscar en toda la biblioteca conserva la consulta y quita los límites de colección, Sin clasificar, etiqueta y tipo. No está disponible en la papelera ni en las vistas generales de colecciones o etiquetas.",
          "Todas las colecciones y Todas las etiquetas buscan por nombre. Al abrir una colección o etiqueta puede buscar elementos dentro de ella. La papelera tiene su propia búsqueda y los resultados normales no la incluyen.",
          "Los elementos fijados quedan primero dentro de una colección. Al borrar una búsqueda ordenada por Más relevantes, el orden vuelve a Más recientes primero.",
        ],
        steps: [
          "Si faltan resultados, revise la colección, la etiqueta y el tipo de elemento actuales.",
          "Para incluir otras colecciones o etiquetas, seleccione Buscar en toda la biblioteca cuando esté disponible.",
        ],
        links: [{ label: "Organizar con colecciones y etiquetas", href: "/help/collections-and-tags" }, { label: "Restaurar un elemento de la papelera", href: "/help/collections-and-tags#trash" }],
      },
      {
        id: "colors",
        title: "Buscar imágenes por color",
        paragraphs: [
          "La búsqueda por color solo encuentra imágenes con una paleta extraída. Los nombres de color desconocidos no devuelven resultados.",
          "color: es el único operador de consulta. OR, las exclusiones y la sintaxis type: no son compatibles. Todos los términos de la consulta deben coincidir con el elemento.",
        ],
        steps: [
          "Si una imagen no tiene paleta, seleccione Extraer paleta en su menú.",
          "Escriba color:red para buscar una familia de colores.",
          "Para tonos parecidos a un color hexadecimal, escriba color:#FF0000.",
          "Para afinar los resultados, añada palabras, como color:red recibo.",
        ],
        links: [{ label: "Extraer y copiar una paleta", href: "/help/images-and-videos#palette" }],
      },
      {
        id: "file-search",
        title: "Buscar en el contenido de los archivos",
        paragraphs: [
          "Keepall lee los documentos guardados localmente durante la búsqueda. Los archivos y las bibliotecas grandes pueden tardar más. La búsqueda incluye el texto que queda fuera de las vistas previas de lectura acortadas.",
          "Los PDF escaneados necesitan una capa de texto seleccionable para coincidir. Keepall no reconoce texto en las imágenes de las páginas de un PDF.",
        ],
        steps: [
          "Si no se pudo buscar en parte del texto de los archivos, seleccione Reintentar búsqueda.",
          "Para el texto de una captura de pantalla, seleccione Leer texto en la imagen guardada.",
          "Revise el texto reconocido.",
          "Busque palabras del resultado revisado.",
        ],
        links: [{ label: "Leer y buscar documentos", href: "/help/documents#search-and-backups" }, { label: "Reconocer el texto de capturas de pantalla", href: "/help/images-and-videos#image-text" }],
      },
    ], action: { label: "Buscar en su biblioteca", href: "/" },
  },
  {
    slug: "documents", category: "Lectura", title: "Leer PDF, Markdown y archivos de texto",
    summary: "Traiga archivos locales a su biblioteca, léalos y guarde sus propias notas junto a ellos.", minutes: "4 min de lectura",
    sections: [
      {
        id: "import",
        title: "Importar un documento",
        paragraphs: [
          "Se admiten archivos TXT y Markdown en UTF-8 de hasta 10 MiB cada uno, y PDF de hasta 50 MiB y 1000 páginas.",
          "Los PDF protegidos con contraseña necesitan una copia desbloqueada. La importación en lote acepta varios archivos o una carpeta.",
          "El filtro Notas incluye los TXT y Markdown importados junto con las notas independientes. El filtro Documentos incluye todos los tipos de documento importados.",
          "Reintentar los archivos con error conserva los archivos que ya se guardaron.",
        ],
        steps: [
          "Abra Guardar elemento.",
          "Seleccione Añadir archivos.",
          "Seleccione el documento.",
          "Elija una colección y etiquetas si las necesita.",
          "Seleccione Guardar.",
          "Seleccione Abrir el elemento completo en el menú del elemento.",
        ],
        links: [{ label: "Importar varios archivos o una carpeta", href: "/help/import#images" }],
      },
      {
        id: "pdf",
        title: "Leer un PDF",
        paragraphs: [
          "Páginas muestra una página cada vez. Continua muestra todo el documento. Página anterior y Página siguiente pasan de una página a otra.",
          "El menú de zoom ofrece Ajustar al ancho y valores del 75 % al 200 %. Los PDF con capa de texto permiten seleccionar texto.",
          "Las páginas escaneadas se pueden ver igualmente. Keepall no reconoce texto en las imágenes de páginas escaneadas de un PDF.",
        ],
        steps: [
          "Seleccione Páginas o Continua.",
          "Para ir a una página, escriba su número en Página.",
          "Pulse Intro.",
          "Elija un nivel de zoom si lo necesita.",
        ],
        visual: { kind: "image", src: pdfImage.src, width: pdfImage.width, height: pdfImage.height, alt: "Un PDF guardado con los controles Páginas y Continua, la navegación por páginas y un menú de zoom", caption: "La navegación por páginas y el zoom quedan sobre el PDF guardado localmente." },
      },
      {
        id: "text-and-markdown",
        title: "Leer y editar archivos de texto",
        paragraphs: [
          "Los archivos TXT muestran el texto guardado. Markdown muestra con formato los títulos, listas, tablas y código compatibles. El Markdown importado no carga imágenes remotas ni HTML incrustado.",
          "Guardar las ediciones cambia la copia de Keepall. El archivo original del dispositivo no cambia.",
          "Las vistas previas de lectura se detienen en 200 000 caracteres. Descargar archivo le da el archivo guardado completo, con sus ediciones.",
        ],
        steps: [
          "Para cambiar el texto guardado, seleccione Editar.",
          "Edite el texto.",
          "Guarde los cambios.",
          "Para conservar una copia aparte, seleccione Descargar archivo.",
        ],
        visual: { kind: "image", src: markdownImage.src, width: markdownImage.width, height: markdownImage.height, alt: "Un documento Markdown mostrado con títulos, una tabla y texto con formato", caption: "Keepall muestra el Markdown importado con su propio diseño de lectura." },
        links: [{ label: "Escribir una nota independiente con imágenes locales", href: "/help/notes" }],
      },
      {
        id: "personal-notes",
        title: "Añadir una nota personal a un documento",
        paragraphs: [
          "Una nota personal se mantiene separada del contenido del documento. Puede usar texto sin formato o Markdown.",
          "Cambiar el título o la nota personal de un PDF no cambia el archivo PDF. Descargar archivo le da una copia del documento guardado.",
        ],
        steps: [
          "Seleccione Editar en el elemento.",
          "Escriba una nota personal.",
          "Guarde los cambios.",
        ],
        links: [{ label: "Recorrer las vistas previas de documentos", href: "/help/preview#content" }],
      },
      {
        id: "search-and-backups",
        title: "Buscar documentos y hacer copias de seguridad",
        paragraphs: [
          "La búsqueda incluye títulos, nombres de archivo, etiquetas, notas personales y el contenido de los archivos guardados. En TXT y Markdown, la búsqueda va más allá de la vista previa de lectura acortada.",
          "La búsqueda en PDF usa el texto seleccionable. Las páginas escaneadas necesitan una capa de texto para coincidir.",
          "La lectura, la edición y la búsqueda de documentos ocurren en este dispositivo. Las copias de seguridad de Keepall incluyen los archivos de documentos y las ediciones guardadas.",
        ],
        steps: [
          "Exporte una copia de seguridad antes de borrar los datos del navegador o trasladar la biblioteca.",
        ],
        links: [{ label: "Buscar en su biblioteca", href: "/help/search" }, { label: "Hacer una copia de seguridad de sus archivos", href: "/help/storage-and-backups#download" }],
      },
    ], action: { label: "Abrir su biblioteca", href: "/" },
  },
  {
    slug: "preview", category: "Navegación", title: "Recorrer sin perder el hilo",
    summary: "Avance por lo guardado en una vista previa rápida y abra el elemento completo cuando quiera más.", minutes: "3 min de lectura",
    sections: [
      {
        id: "open",
        title: "Abrir la vista previa rápida",
        paragraphs: [
          "La vista previa recorre la colección, la etiqueta o los resultados de búsqueda actuales. Empieza en el último elemento enfocado o en el primer resultado.",
          "Obtener vista previa y Actualizar la vista previa son acciones distintas. Piden metadatos del enlace en línea, como un título, una descripción y una portada.",
          "Guardar para leer sin conexión y Actualizar el artículo guardado guardan el texto legible del artículo. Ese texto aparece en la página completa del elemento.",
        ],
        steps: [
          "Seleccione Vista previa, junto a los controles de cuadrícula y lista.",
          "Para empezar por un elemento concreto, seleccione Vista previa en su menú.",
        ],
        visual: { kind: "image", src: previewImage.src, width: previewImage.width, height: previewImage.height, alt: "Una vista previa rápida de un documento con los controles Atrás, Siguiente y Abrir el elemento completo sobre la biblioteca", caption: "La vista previa rápida mantiene los resultados actuales detrás del elemento que está leyendo." },
      },
      {
        id: "keyboard",
        title: "Usar la vista previa con el teclado",
        paragraphs: [
          "Atrás y Siguiente siguen el orden actual de los resultados. Espacio es el atajo predeterminado de Vista previa de los resultados. Las flechas siguen recorriendo los elementos mientras la vista previa está abierta.",
          "Mayús con una flecha amplía una selección en la biblioteca. Esc cierra la vista previa y devuelve el foco al último elemento visto.",
          "Intro abre la página completa del elemento. El título de un enlace puede abrir en cambio el sitio web original.",
          "En Configuración, General, Atajos de la app puede cambiar Vista previa de los resultados. Una nueva asignación reemplaza a Espacio.",
        ],
        steps: [
          "En la biblioteca, use Tab para enfocar una ficha o una fila.",
          "Use las flechas para moverse entre los elementos.",
          "Pulse Espacio, o el atajo asignado a Vista previa de los resultados.",
          "Use Atrás, Siguiente o las flechas para recorrer.",
          "Para leer el elemento completo, pulse Intro o seleccione Abrir el elemento completo.",
        ],
        links: [{ label: "Leer un artículo guardado", href: "/help/saved-articles#read" }],
      },
      {
        id: "content",
        title: "Leer contenido en la vista previa",
        paragraphs: [
          "Las notas y los documentos se pueden leer en la vista previa. Los archivos de video locales tienen controles de reproducción. Las notas de las imágenes se desplazan aparte, debajo del medio.",
          "En las imágenes, Ajustar muestra la imagen entera. Desplazar muestra una captura larga al ancho disponible.",
          "Los controles de la galería pasan de una imagen a otra dentro de un elemento. Atrás y Siguiente pasan de un elemento guardado a otro.",
          "La vista previa de un enlace muestra la portada, la descripción, el origen y la nota personal. El artículo guardado está en la página completa del elemento.",
        ],
        links: [{ label: "Leer archivos de documentos", href: "/help/documents" }, { label: "Reproducir un video guardado", href: "/help/images-and-videos#videos" }],
      },
      {
        id: "list",
        title: "Cambiar el diseño de la lista",
        paragraphs: [
          "La vista de cuadrícula y la de lista muestran los mismos resultados de búsqueda y la misma colección. Automático ajusta las columnas de la lista al ancho disponible.",
        ],
        steps: [
          "Seleccione Vista de lista, junto a Vista previa.",
          "Abra Columnas de la lista.",
          "Elija Automático, 1 columna, 2 columnas o 3 columnas.",
        ],
      },
    ], action: { label: "Recorrer su biblioteca", href: "/" },
  },
  {
    slug: "notes", category: "Escritura", title: "Escribir notas con texto e imágenes",
    summary: "Guarde una nota sencilla o use Markdown para títulos, tablas, código e imágenes guardadas localmente.", minutes: "3 min de lectura",
    sections: [
      {
        id: "write",
        title: "Escribir una nota",
        paragraphs: [
          "Las notas independientes no necesitan un enlace ni un archivo multimedia. El título, la colección y las etiquetas son opcionales. Las notas empiezan como texto sin formato.",
          "Markdown activa el formato. Vista previa muestra la nota con formato. Editar vuelve a la escritura.",
        ],
        steps: [
          "Abra Guardar elemento.",
          "Escriba la nota.",
          "Añada un título, una colección o etiquetas si los necesita.",
          "Para dar formato, active Markdown.",
          "Seleccione Vista previa para comprobar el resultado.",
          "Seleccione Guardar antes de cerrar el editor.",
          "Para cambiar la nota más tarde, seleccione Editar en su menú.",
        ],
        visual: { kind: "image", src: noteImage.src, width: noteImage.width, height: noteImage.height, alt: "El editor de notas con los controles Markdown, Editar y Vista previa y una imagen local adjunta", caption: "El editor le permite comprobar el formato y colocar imágenes entre párrafos." },
      },
      {
        id: "format",
        title: "Dar formato a una nota con Markdown",
        paragraphs: [
          "Markdown admite títulos, listas, negrita, cursiva, resaltado, código en línea, bloques de código y tablas.",
          "Marque una casilla de una lista de tareas en la página de la nota y la nota se guarda al instante. Los cambios en el Markdown, en Editar, también actualizan las casillas.",
        ],
        steps: [
          "Para un título, empiece la línea con # y un espacio.",
          "Para un elemento de lista, empiece la línea con - y un espacio.",
          "Para una lista numerada, empiece la línea con un número seguido de un punto y un espacio.",
          "Para negrita, use **texto**.",
          "Para cursiva, use *texto*.",
          "Para resaltar texto con el color de acento de Keepall, use ==texto==.",
          "Para código en línea, ponga el texto entre comillas invertidas.",
          "Seleccione Vista previa para comprobar el formato.",
          "Guarde los cambios.",
        ],
      },
      {
        id: "images",
        title: "Añadir una imagen a una nota",
        paragraphs: [
          "Las imágenes locales adjuntas están disponibles en las notas independientes. El editor muestra los adjuntos debajo de sus controles.",
          "Keepall guarda las imágenes adjuntas localmente y las incluye en las copias de seguridad. El Markdown importado no carga enlaces a imágenes remotas.",
        ],
        steps: [
          "Abra la nota independiente en Editar.",
          "Coloque el cursor donde debe aparecer la imagen.",
          "Seleccione Añadir imagen en el cursor.",
          "Elija una imagen del dispositivo.",
          "Para quitar un adjunto, seleccione Quitar junto a él.",
          "Guarde los cambios.",
        ],
        links: [{ label: "Archivos de imagen compatibles y límites", href: "/help/images-and-videos#images" }, { label: "Leer archivos Markdown importados", href: "/help/documents#text-and-markdown" }],
      },
      {
        id: "personal-notes",
        title: "Añadir una nota personal a otro elemento",
        paragraphs: [
          "Los enlaces, imágenes, videos y documentos pueden tener notas personales. Se puede usar texto sin formato o Markdown.",
          "La nota se mantiene separada del contenido del artículo o del documento. La búsqueda incluye el texto de la nota. Las imágenes locales adjuntas solo están disponibles en las notas independientes.",
        ],
        steps: [
          "Seleccione Editar en el menú del elemento.",
          "Escriba por qué guardó el elemento o lo que necesita recordar.",
          "Guarde los cambios.",
        ],
        links: [{ label: "Buscar en sus notas", href: "/help/search" }],
      },
    ], action: { label: "Escribir una nota", href: "/" },
  },
];
