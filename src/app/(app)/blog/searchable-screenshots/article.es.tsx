import Image from "next/image";
import toolsImage from "../../../../../public/marketing/app-image-tools-detail.webp";
import searchImage from "../../../../../public/marketing/app-search-files.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";

/** Spanish translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Encuentre capturas de pantalla guardadas por su texto y sus colores",
  description: "Permita buscar el texto en inglés de las capturas de pantalla, extraiga colores útiles y previsualice las imágenes que guardó en Keepall.",
  eyebrow: "Biblioteca de capturas",
  readTime: "4 min de lectura",
  contents: [
    { href: "#text", label: "Reconocer el texto de la captura" },
    { href: "#find", label: "Buscar palabras de la imagen" },
    { href: "#palette", label: "Extraer una paleta y buscar por color" },
    { href: "#preview", label: "Previsualizar los resultados" },
    { href: "#backup", label: "Hacer una copia de seguridad de las imágenes y los resultados" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Guarde las capturas que piensa volver a usar</h2>
        <p>Una captura de pantalla puede contener una instrucción útil, un número de recibo o un detalle de diseño. Más adelante, puede que recuerde mejor sus palabras o sus colores que su nombre de archivo. Keepall puede reconocer texto en inglés en las imágenes y extraer una paleta de colores para que pueda buscar esos detalles.</p>
        <p>Empiece con una captura que necesite para una tarea actual. Elija Guardar elemento y luego Añadir archivos, o pegue la imagen con Ctrl/⌘ + V. Añada un enlace de origen si viene de un sitio web y una nota breve que explique por qué la guardó. Elija una colección y guarde.</p>
      </section>
      <section id="text">
        <h2>Reconocer el texto de la captura</h2>
        <ol>
          <li>Abra la imagen guardada y su menú de tres puntos.</li>
          <li>Elija Leer texto. Mientras se ejecuta el reconocimiento aparece el progreso; Cancelar lo detiene.</li>
          <li>Revise el resultado seleccionable en la tarjeta Texto de la captura, debajo de la imagen.</li>
          <li>Use el control de copiar si necesita el texto en otro lugar.</li>
        </ol>
        <p>El reconocimiento se ejecuta en su dispositivo. El motor y los datos de inglés necesitan conexión con Keepall la primera vez. Después, el uso sin conexión depende de que su navegador conserve esos archivos. El texto ya reconocido se queda en la biblioteca local.</p>
        <p>Las imágenes más nítidas y los recortes más cercanos suelen dar mejores resultados. Compare los números y las palabras importantes con la imagen original. Si el reconocimiento falla, elija Reintentar la lectura del texto. Use Volver a leer el texto para actualizar un resultado existente.</p>
        <figure className="kb-figure kb-figure-reader"><Image src={toolsImage} sizes="(max-width: 580px) calc(100vw - 40px), 620px" alt="Las tarjetas Paleta y Texto de la captura de Keepall, con las muestras de color extraídas y el texto en inglés reconocido" /><figcaption>Las herramientas de imagen guardan una paleta y el texto reconocido debajo de la imagen. Revise el texto antes de fiarse de él.</figcaption></figure>
        <p>La <Link href={path("/help/images-and-videos#image-text")}>guía del texto de las imágenes</Link> explica los controles y los límites. Esta herramienta reconoce texto en inglés en las imágenes. No reconoce páginas escaneadas de PDF ni transcribe el audio de los videos.</p>
      </section>
      <section id="find">
        <h2>Buscar palabras de la imagen</h2>
        <p>Vuelva a la biblioteca y busque una palabra que vea en el texto reconocido. El ejemplo de arriba incluye «FIELD NOTES». Buscar «field notes» encuentra esa imagen junto con los archivos que contienen las mismas palabras.</p>
        <figure className="kb-figure"><Image src={searchImage} sizes="(max-width: 580px) calc(100vw - 40px), 760px" alt="Una búsqueda de field notes en Keepall que muestra un fragmento de texto de la imagen en la captura coincidente, junto a resultados en Markdown y PDF" /><figcaption>El fragmento de texto de la imagen muestra una coincidencia del reconocimiento, aunque el título de la captura sea Sunday studio.</figcaption></figure>
        <p>Use el filtro de tipo para limitar los resultados a imágenes, o abra la colección donde guardó la captura. La búsqueda se mantiene dentro de los filtros actuales de colección, etiqueta y tipo. Revíselos si espera un resultado que no aparece.</p>
        <p>Consulte <Link href={path("/help/search#words")}>buscar palabras guardadas</Link> y <Link href={path("/help/search#scope")}>cambiar dónde se busca</Link>.</p>
      </section>
      <section id="palette">
        <h2>Extraer una paleta y buscar por color</h2>
        <p>Abra el menú de tres puntos de la imagen y elija Extraer paleta. Keepall toma localmente hasta seis colores dominantes. Seleccione una muestra en la tarjeta Paleta para copiar su código hexadecimal.</p>
        <p>Para encontrar colores parecidos, haga clic derecho en una muestra y elija Buscar colores parecidos en la biblioteca. También puede escribir una consulta en la búsqueda de la biblioteca:</p>
        <ul>
          <li><code>color:red</code> encuentra imágenes de la amplia familia de los rojos.</li>
          <li><code>color:#B34632</code> encuentra tonos parecidos al color rojizo que muestra la paleta de este ejemplo.</li>
          <li><code>color:red recibo</code> exige a la vez un color coincidente y la palabra recibo en algún lugar del elemento.</li>
        </ul>
        <p>Solo las imágenes con una paleta extraída pueden coincidir con una consulta de color. Extraiga primero las paletas de las imágenes que quiere comparar. Consulte los <Link href={path("/help/images-and-videos#palette")}>controles de la paleta</Link> y la <Link href={path("/help/search#colors")}>búsqueda por color</Link>.</p>
      </section>
      <section id="preview">
        <h2>Previsualizar los resultados</h2>
        <p>Elija Vista previa junto a los controles de cuadrícula y lista, o elija Vista previa en el menú de un elemento concreto. Use Atrás y Siguiente para comparar los elementos guardados en el orden actual de los resultados.</p>
        <p>Con una captura larga, elija Desplazar para leerla al ancho disponible. Elija Ajustar para ver la imagen entera. Los botones de la galería recorren las imágenes de un mismo elemento; Atrás y Siguiente pasan de un guardado a otro. Esc cierra la vista previa y vuelve a la biblioteca.</p>
        <p>Use la <Link href={path("/help/preview#content")}>guía de la vista previa de imágenes</Link> para conocer los controles. Cuando encuentre la captura, añada a su nota personal las palabras que le habrían facilitado la búsqueda.</p>
      </section>
      <section id="backup">
        <h2>Hacer una copia de seguridad de las imágenes y los resultados</h2>
        <p>Las copias de seguridad de Keepall incluyen las imágenes originales guardadas, las paletas y el texto reconocido. Después de añadir o analizar un lote útil, abra Configuración, elija Almacenamiento y copias de seguridad y luego Exportar copia de seguridad. Guarde el archivo fuera de la app.</p>
        <p>Cada imagen de una galería conserva su propio análisis. Reemplazar o quitar el original también elimina su paleta y su texto reconocido. Siga la <Link href={path("/help/storage-and-backups#download")}>guía de copias de seguridad</Link> antes de borrar los datos del navegador o trasladar su biblioteca.</p>
        <Link href="/" className="ka-button">Abrir su biblioteca</Link>
      </section>
    </>
  ),
};
