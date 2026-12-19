import type { CatalogueOf } from "../en";
import type { siteBlogMessages as english } from "../en/site-blog";

/** Spanish text for ../en/site-blog.ts, key for key. */
export const siteBlogMessages: CatalogueOf<typeof english> = {
  SiteBlog: {
    metaTitle: "Blog · Keepall",
    metaDescription: "Flujos de trabajo prácticos con Keepall para referencias de diseño, marcadores del navegador, investigación de proyectos y capturas de pantalla con búsqueda.",
    /** The shorter description shown when the page is shared. */
    shareDescription: "Formas prácticas de crear una biblioteca personal que pueda volver a usar.",
    eyebrow: "Blog",
    title: "Saque partido a lo que guarda.",
    description: "Guarde referencias, organice marcadores, lea investigaciones de proyectos y encuentre capturas de pantalla por su texto o sus colores.",
    postsLabel: "Artículos sobre flujos de trabajo",
    /** Above each article's title: its category and read time, both from the article. */
    postMeta: "{category} · {readTime}",
    posts: {
      "design-reference-library": {
        summary: "Conserve el diseño, la imagen o el pequeño detalle que le llamó la atención, junto con una nota sobre por qué encaja en su proyecto.",
        read: "Leer el flujo de diseño",
      },
      "browser-bookmarks": {
        summary: "Importe una exportación HTML, organice una carpeta útil y añada notas que le ayuden a encontrar enlaces antiguos.",
        read: "Leer el flujo de marcadores",
      },
      "project-research": {
        summary: "Lea artículos guardados, PDF y Markdown en una sola colección y luego anote las decisiones que le ayudan a tomar.",
        read: "Leer el flujo de investigación",
      },
      "searchable-screenshots": {
        summary: "Reconozca texto en inglés, extraiga una paleta y busque detalles que recuerde de una imagen.",
        read: "Leer el flujo de capturas de pantalla",
      },
      "keepall-vs-raindrop": {
        summary: "En qué es mejor Raindrop.io, en qué se diferencia Keepall, cuánto cuesta cada uno y cómo traer sus marcadores de Raindrop.io.",
        read: "Leer la comparación con Raindrop.io",
      },
      "keepall-vs-mymind": {
        summary: "Orden automático con IA o colecciones propias, una cuenta sincronizada o una biblioteca en su dispositivo, y cómo trasladar lo guardado.",
        read: "Leer la comparación con mymind",
      },
      "local-first-bookmark-manager": {
        summary: "Qué gana y qué pierde cuando su biblioteca se queda en el navegador, y cómo protegerla con copias de seguridad.",
        read: "Leer sobre las bibliotecas locales",
      },
      "keepall-vs-are-na": {
        summary: "Canales públicos y conexiones o una biblioteca privada: en qué destaca Are.na, cuánto cuesta cada uno y cómo trasladar sus bloques.",
        read: "Leer la comparación con Are.na",
      },
      "keepall-vs-eagle": {
        summary: "Un gestor de recursos de escritorio o una biblioteca en su navegador: formatos, complementos, herramientas de imagen, precio y cómo trasladar sus archivos.",
        read: "Leer la comparación con Eagle",
      },
      "keepall-vs-milanote": {
        summary: "Tableros que organiza y comparte, o una biblioteca en la que busca: en qué destaca Milanote, cuánto cuesta cada uno y cómo trasladar su trabajo.",
        read: "Leer la comparación con Milanote",
      },
    },
    /** Labels drawn over article thumbnails. */
    researchThumbnail: "Lectura e investigación",
    toolsThumbnail: "Texto y color",
    comparisonThumbnail: "Comparación",
    localThumbnail: "En su dispositivo",
    helpTitle: "¿Busca un paso concreto?",
    helpBody: "Las <help>guías de ayuda</help> tratan sobre cómo guardar, importar, usar colecciones, buscar y hacer copias de seguridad. Empiece por ahí cuando necesite encontrar un control o comprobar cómo funciona algo.",
  },
  /** The frame around a blog article: its sidebar and table of contents. */
  SiteBlogArticle: {
    navigation: "Navegación del artículo",
    allArticles: "← Todos los artículos",
    contents: "En este artículo",
  },
};
