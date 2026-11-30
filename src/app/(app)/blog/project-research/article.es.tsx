import Image from "next/image";
import articleImage from "../../../../../public/marketing/app-article-reader-detail.webp";
import pdfImage from "../../../../../public/marketing/app-pdf-reader-detail.webp";
import markdownImage from "../../../../../public/marketing/app-markdown-document-detail.webp";
import searchImage from "../../../../../public/marketing/app-search-files.webp";
import previewImage from "../../../../../public/marketing/app-preview-document.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";

/** Spanish translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Mantenga juntas la investigación de un proyecto y sus propias notas",
  description: "Guarde artículos, importe PDF y Markdown, y anote qué significa cada fuente para su proyecto en una sola colección de Keepall.",
  eyebrow: "Investigación de proyectos",
  readTime: "5 min de lectura",
  contents: [
    { href: "#articles", label: "Guardar el artículo que necesita leer" },
    { href: "#files", label: "Importar PDF y Markdown" },
    { href: "#notes", label: "Mantener aparte sus conclusiones" },
    { href: "#search", label: "Encontrar un fragmento y comparar fuentes" },
    { href: "#backup", label: "Hacer una copia de seguridad de la investigación" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Reúna las fuentes de una sola pregunta</h2>
        <p>Planificar una sala de lectura puede implicar un artículo sobre iluminación, un PDF con medidas y un plan en Markdown que escribió usted mismo. Guárdelos en una sola colección del proyecto para comparar el material de origen con sus decisiones.</p>
        <p>Empiece con una nota que formule la pregunta, como «¿Dónde debe ir el escritorio y qué iluminación necesitará?». En Guardar elemento, escriba un nombre de colección, elija Crear colección y guarde. Elija esa colección para las fuentes que añada a continuación.</p>
      </section>
      <section id="articles">
        <h2>Guardar el artículo que necesita leer</h2>
        <ol>
          <li>Elija Guardar elemento y pegue la dirección de la página.</li>
          <li>Seleccione la colección del proyecto, añada una nota sobre por qué importa esta fuente y guarde.</li>
          <li>Abra el menú del enlace guardado y elija Abrir el elemento completo.</li>
          <li>Elija Guardar para leer sin conexión y espere a que aparezca el artículo guardado.</li>
        </ol>
        <p>La captura de artículos necesita conexión. Solicita la página pública a través del servidor de Keepall y guarda una copia legible en su biblioteca. Algunas páginas requieren iniciar sesión o bloquean la captura. Si falla, el enlace y su nota siguen guardados.</p>
        <figure className="kb-figure kb-figure-reader"><Image src={articleImage} sizes="(max-width: 580px) calc(100vw - 40px), 620px" alt="El lector de artículos guardados de Keepall con el origen, el autor, el texto del artículo, una fotografía y el control Actualizar el artículo guardado" /><figcaption>Un artículo guardado con el diseño de lectura de Keepall. Abrir el original vuelve al sitio web de origen.</figcaption></figure>
        <p>Use <Link href={path("/help/saved-articles#capture")}>la guía de artículos guardados</Link> para conocer la captura y sus límites. Un artículo guardado conserva el contenido legible; no archiva las herramientas interactivas ni el diseño original del sitio web.</p>
      </section>
      <section id="files">
        <h2>Importar PDF y Markdown</h2>
        <p>Elija Guardar elemento y luego Añadir archivos para seleccionar un PDF, un archivo de texto UTF-8 o un archivo Markdown. Elija la colección del proyecto y guarde. Use Importación en lote para varios archivos o una carpeta.</p>
        <p>Abra el menú de un PDF y elija Abrir el elemento completo. Use Páginas para leer una página cada vez o Continua para leer de corrido. El menú de zoom le permite elegir Ajustar al ancho o un porcentaje. Los PDF con texto seleccionable se pueden buscar; las imágenes de páginas escaneadas se pueden ver, pero Keepall no reconoce su texto.</p>
        <figure className="kb-figure kb-figure-reader"><Image src={pdfImage} sizes="(max-width: 580px) calc(100vw - 40px), 620px" alt="Un PDF guardado localmente en Keepall con los controles Páginas, Continua, navegación por páginas y Ajustar al ancho sobre la página de lectura" /><figcaption>El lector de PDF mantiene la navegación por páginas y el zoom sobre su archivo guardado.</figcaption></figure>
        <p>Markdown es útil para un plan que va revisando a medida que lee. Keepall muestra con formato los títulos, las listas, las tablas y el código. Use Editar para cambiar el texto guardado. Esas ediciones afectan a la copia de Keepall, mientras que el archivo original de su dispositivo no cambia.</p>
        <figure className="kb-figure"><Image src={markdownImage} sizes="(max-width: 580px) calc(100vw - 40px), 760px" alt="Un plan en Markdown importado y mostrado en Keepall con títulos, una lista, una tabla y un bloque de código" /><figcaption>Un plan en Markdown importado en Keepall. Descargar archivo incluye las ediciones hechas en esta copia guardada.</figcaption></figure>
        <p>La <Link href={path("/help/documents#import")}>guía de documentos</Link> explica los límites de los archivos. El Markdown importado no carga imágenes remotas ni HTML incrustado.</p>
      </section>
      <section id="notes">
        <h2>Mantener aparte sus conclusiones</h2>
        <p>Use la acción Editar de un elemento para añadir una nota personal. Describa cómo cambia su plan esa fuente, por ejemplo: «Comprobar si la lámpara del escritorio llega al borde trasero de la mesa». Esta nota se mantiene separada del contenido del artículo o del documento.</p>
        <p>Guarde las decisiones que afectan a todo el proyecto en una nota independiente dentro de la misma colección. Anote la decisión, la fuente que la respalda y cualquier pregunta que aún deba responder. Actualícela después de leer, en lugar de copiar en ella cada fragmento.</p>
        <p>Consulte <Link href={path("/help/notes#personal-notes")}>notas personales en elementos guardados</Link> y <Link href={path("/help/notes#write")}>escribir una nota independiente</Link>.</p>
      </section>
      <section id="search">
        <h2>Encontrar un fragmento y comparar fuentes</h2>
        <p>Abra la colección del proyecto y busque palabras del fragmento que recuerda. La búsqueda incluye notas personales, artículos guardados, Markdown y el texto seleccionable de los PDF. Los fragmentos muestran de dónde viene cada coincidencia. Los archivos grandes pueden tardar más en buscarse.</p>
        <figure className="kb-figure"><Image src={searchImage} sizes="(max-width: 580px) calc(100vw - 40px), 760px" alt="Resultados de búsqueda de field notes en Keepall con coincidencias resaltadas en un Markdown guardado, un PDF y el texto reconocido de una imagen" /><figcaption>Buscar field notes encuentra el texto de los archivos guardados además de los títulos. Los fragmentos indican el contenido que coincide.</figcaption></figure>
        <p>Elija Vista previa para recorrer los resultados actuales con Atrás y Siguiente. Las notas y los documentos se pueden leer en la vista previa. Para un artículo guardado, elija Abrir el elemento completo para leer su texto.</p>
        <figure className="kb-figure"><Image src={previewImage} sizes="(max-width: 580px) calc(100vw - 40px), 760px" alt="Un documento Markdown en la vista previa rápida de Keepall con Atrás, Siguiente y Abrir el elemento completo debajo" /><figcaption>La vista previa muestra un documento sobre la biblioteca para que pueda volver a los mismos resultados.</figcaption></figure>
        <p>Si falta algo, revise los filtros de colección, etiqueta y tipo. La <Link href={path("/help/search#scope")}>guía sobre dónde se busca</Link> explica cómo ampliar la búsqueda, y la <Link href={path("/help/preview#content")}>guía de la vista previa</Link> explica qué contenido puede leer ahí.</p>
      </section>
      <section id="backup">
        <h2>Hacer una copia de seguridad de la investigación</h2>
        <p>Después de importar fuentes o hacer ediciones importantes, abra Configuración, elija Almacenamiento y copias de seguridad y luego Exportar copia de seguridad. Guarde el archivo descargado fuera de la app. Incluye los artículos guardados, los documentos con sus ediciones y sus notas personales.</p>
        <p>Su biblioteca vive en este perfil del navegador, en este dispositivo. Antes de cambiar de navegador o borrar los datos del sitio, siga la <Link href={path("/help/storage-and-backups#download")}>guía de copias de seguridad</Link>. Importar una copia de seguridad en otro dispositivo traslada una copia; no mantiene las dos bibliotecas sincronizadas.</p>
        <Link href="/" className="ka-button">Abrir su biblioteca</Link>
      </section>
    </>
  ),
};
