import Image from "next/image";
import bookmarkImportImage from "../../../../../public/help/bookmark-import.webp";
import bookmarkResultImage from "../../../../../public/help/bookmark-result.webp";
import bookmarksImage from "../../../../../public/marketing/app-bookmarks.webp";
import bookmarkNoteImage from "../../../../../public/marketing/app-bookmark-note.webp";
import bookmarkSearchImage from "../../../../../public/marketing/app-bookmark-search.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";

/** Spanish translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Importe los marcadores del navegador y vuelva a encontrarlos",
  description: "Importe los marcadores del navegador en Keepall y encuéntrelos más fácilmente con colecciones, notas personales y la búsqueda.",
  eyebrow: "Marcadores del navegador",
  readTime: "5 min de lectura",
  contents: [
    { href: "#import", label: "Exportar e importar sus marcadores" },
    { href: "#check", label: "Revisar una carpeta conocida" },
    { href: "#organize", label: "Organizar un grupo útil" },
    { href: "#find", label: "Añadir notas que pueda buscar" },
    { href: "#backup", label: "Hacer una copia de seguridad de la biblioteca" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Empiece por lo que ya guardó</h2>
        <p>Los marcadores antiguos pueden seguir sirviendo para un proyecto, un curso o un viaje actuales. Empiece por una carpeta que quiera volver a usar.</p>
        <p>Impórtelos en Keepall para añadir notas personales y recorrerlos junto a sus archivos e imágenes guardados. La exportación deja los marcadores del navegador como están.</p>
      </section>
      <section id="import">
        <h2>Exportar e importar sus marcadores</h2>
        <p>Use el administrador de marcadores de su navegador para exportar los marcadores como archivo HTML. Conserve esa exportación original hasta haber revisado la importación. Si ya tiene elementos importantes en Keepall, <Link href={path("/help/storage-and-backups#download")}>descargue una copia de seguridad</Link> antes de añadir un lote grande.</p>
        <ol>
          <li>Abra Keepall en el perfil del navegador donde quiere tener esta biblioteca.</li>
          <li>Elija Guardar elemento, luego Importación en lote e Importar marcadores del navegador.</li>
          <li>Seleccione la exportación HTML de su navegador.</li>
          <li>Elija cómo actualizan las colecciones las carpetas del navegador cuando un enlace ya existe y luego elija Importar marcadores.</li>
          <li>Lea los totales de añadidos, combinados y omitidos en Importación en lote y luego elija Listo.</li>
        </ol>
        <p>La <Link href={path("/help/import#bookmarks")}>guía de importación de marcadores</Link> explica estos pasos. Una exportación de marcadores del navegador y una copia de seguridad de Keepall son archivos distintos. Use la opción de importar marcadores para la exportación HTML.</p>
        <figure className="kb-figure kb-figure-compact">
          <Image src={bookmarkImportImage} width={960} height={1116} sizes="(max-width: 580px) calc(100vw - 64px), 480px" alt="Cuadro Importar marcadores del navegador con las opciones Carpeta del navegador → solo Sin clasificar, Mantener las colecciones de Keepall y Prevalecen las carpetas del navegador" />
          <figcaption>La opción predeterminada mueve los enlaces de Sin clasificar a la colección de su carpeta del navegador. Los enlaces ya clasificados conservan su colección de Keepall.</figcaption>
        </figure>
        <p>Las etiquetas del navegador se añaden con todas las opciones. Los enlaces nuevos usan su carpeta del navegador como colección. La elección de arriba afecta a los enlaces existentes.</p>
        <figure className="kb-figure kb-figure-compact">
          <Image src={bookmarkResultImage} width={960} height={848} sizes="(max-width: 580px) calc(100vw - 64px), 480px" alt="Importación en lote con el resultado de los marcadores: 5 añadidos, 0 combinados y 0 omitidos tras importar la exportación HTML de ejemplo" />
          <figcaption>Esta exportación de ejemplo añadió cinco enlaces. Lea su propio resultado antes de cerrar el cuadro.</figcaption>
        </figure>
        <p>Es una importación única. Los cambios posteriores en el administrador de marcadores de su navegador no actualizan automáticamente su biblioteca de Keepall.</p>
      </section>
      <section id="check">
        <h2>Revisar una carpeta conocida</h2>
        <p>Elija una carpeta que conozca bien y abra su colección. Revise algunos títulos y luego use su dirección de origen para confirmar que el enlace lleva adonde espera. Conserve el archivo original mientras investiga cualquier cosa que parezca incorrecta.</p>
        <p>Elija Todos los elementos para recorrer toda la biblioteca o una colección para ver un solo grupo. Abajo, la carpeta importada Weeknight recipes contiene tres enlaces con sus títulos y direcciones de origen exportados.</p>
        <figure className="kb-figure">
          <Image src={bookmarksImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="La colección Weeknight recipes con los tres enlaces de recetas importados de la exportación de marcadores de ejemplo" />
          <figcaption>Una carpeta del navegador se convierte en una colección de Keepall. Estos enlaces importados se muestran sin vistas previas de los sitios web.</figcaption>
        </figure>
        <p>Importar un marcador guarda su dirección. El sitio web original puede cambiar o desaparecer. Anote los detalles importantes en una nota personal o <Link href={path("/help/saved-articles#capture")}>guarde una copia legible del artículo</Link> cuando sea posible.</p>
      </section>
      <section id="organize">
        <h2>Organizar un grupo útil</h2>
        <p>Elija una colección que necesite ahora. Cambie los títulos poco claros, mueva lo que esté mal ubicado y añada notas a los enlaces útiles.</p>
        <p>Use una colección para el grupo de enlaces que quiere abrir en conjunto. Use una etiqueta para una idea que atraviesa esos grupos. Por ejemplo, una etiqueta «entre semana» puede conectar recetas de colecciones distintas. Añádala solo donde le ayude a decidir qué cocinar.</p>
        <p>Los elementos sin colección aparecen en Sin clasificar. Déjelos ahí hasta saber dónde encajan.</p>
        <p>Consulte <Link href={path("/help/collections-and-tags#collections")}>mover lo guardado a colecciones</Link> y <Link href={path("/help/collections-and-tags#tags")}>añadir etiquetas</Link> para conocer los controles.</p>
      </section>
      <section id="find">
        <h2>Añadir notas que pueda buscar</h2>
        <p>Añada una nota personal con las palabras por las que buscaría. Para una receta, pruebe con «cena rápida de lentejas, ingredientes de despensa». Para un tutorial, describa el problema que le ayudó a resolver.</p>
        <p>Pruebe a buscar esas palabras antes de reorganizar más elementos. Keepall busca en títulos, etiquetas, notas y direcciones de origen. Puede afinar los resultados por colección, etiqueta o tipo de elemento. Si falta algo que esperaba, borre esos filtros y vuelva a intentarlo.</p>
        <p>Abra el menú de tres puntos de un elemento y elija Editar para añadir su nota; luego elija Guardar cambios. En este ejemplo, el enlace importado de la sopa de lentejas tiene la nota «Quick pantry dinner». Buscar «pantry dinner» lo encuentra aunque esas palabras no estén en su título.</p>
        <figure className="kb-figure kb-figure-compact">
          <Image src={bookmarkNoteImage} width={1344} height={1408} sizes="(max-width: 580px) calc(100vw - 64px), 480px" alt="Cuadro Editar datos del enlace con el título importado de la sopa de lentejas y una nota que empieza por Quick pantry dinner" />
          <figcaption>Editar mantiene su nota personal separada del título del marcador. Elija Guardar cambios cuando termine.</figcaption>
        </figure>
        <figure className="kb-figure">
          <Image src={bookmarkSearchImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Keepall buscando pantry dinner en todos los elementos y encontrando el enlace importado de la sopa de lentejas gracias a su nota personal guardada" />
          <figcaption>Las palabras resaltadas vienen de la nota añadida a este marcador importado.</figcaption>
        </figure>
        <p>Consulte la <Link href={path("/help/search#words")}>guía de búsqueda</Link> para afinar los resultados. Si le costó encontrar un elemento, añada a su nota las palabras que buscó.</p>
      </section>
      <section id="backup">
        <h2>Hacer una copia de seguridad de su biblioteca</h2>
        <p>Los enlaces importados y sus ediciones se quedan en este perfil del navegador, en este dispositivo. Otro navegador u otro dispositivo tiene una biblioteca separada. Después de revisar la importación y añadir contexto útil, exporte una copia de seguridad de Keepall.</p>
        <p>En Configuración, abra Almacenamiento y copias de seguridad y elija Exportar copia de seguridad. Guarde el archivo descargado en algún lugar fuera de la app. Su HTML de marcadores original sigue siendo útil, pero no contiene las notas ni la organización que añadió en Keepall.</p>
        <p>Siga la <Link href={path("/help/storage-and-backups#download")}>guía de copias de seguridad</Link> para conservar una copia de recuperación, o la <Link href={path("/help/import#backup")}>guía de restauración</Link> para trasladar su biblioteca a otro navegador.</p>
        <Link href="/" className="ka-button">Abrir su biblioteca</Link>
      </section>
    </>
  ),
};
