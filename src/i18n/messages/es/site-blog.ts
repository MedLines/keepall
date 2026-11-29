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
    },
    /** Labels drawn over two article thumbnails. */
    researchThumbnail: "Lectura e investigación",
    toolsThumbnail: "Texto y color",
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
