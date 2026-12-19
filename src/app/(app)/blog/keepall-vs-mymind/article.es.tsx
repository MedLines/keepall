import Image from "next/image";
import searchImage from "../../../../../public/marketing/app-search-files.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** Spanish translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Keepall o mymind: organizar su biblioteca usted mismo o dejar que la ordene la IA",
  description: "En qué se diferencian Keepall y mymind en organización, búsqueda, almacenamiento, plataformas y precio, y para quién es cada uno.",
  eyebrow: "Comparación",
  readTime: "6 min de lectura",
  contents: [
    { href: "#organize", label: "Ordenado por la IA o por usted" },
    { href: "#search", label: "Búsqueda e imágenes" },
    { href: "#storage", label: "Dónde se guardan sus elementos" },
    { href: "#price", label: "Precio" },
    { href: "#move", label: "Pasar de mymind a Keepall" },
    { href: "#choose", label: "Cuál elegir" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Dos espacios privados, de formas distintas</h2>
        <p>mymind y Keepall son espacios personales para enlaces, notas, imágenes y artículos. Ninguno tiene funciones sociales.</p>
        <p>Se diferencian en dos cosas. En los planes con IA de mymind, la IA ordena y etiqueta lo que guarda, y mymind lo sincroniza entre sus dispositivos. Keepall le deja organizar a usted y guarda la biblioteca en un solo dispositivo.</p>
        <p>Esta comparación se basa en el sitio web y las páginas de ayuda de mymind tal como estaban en diciembre de 2026. Revise sus páginas antes de decidir.</p>
      </section>
      <section id="organize">
        <h2>Ordenado por la IA o por usted</h2>
        <p>mymind dice que «las carpetas están muertas». En los planes Student of Life y Mastermind, la IA etiqueta y agrupa lo que guarda, con etiquetado de imágenes con IA y Smart Spaces, que reúnen lo guardado relacionado. Solo Mastermind añade resúmenes con IA de artículos y PDF. El plan The Bookmarker no tiene funciones de IA.</p>
        <p>Keepall no etiqueta automáticamente. Usted ordena lo guardado en colecciones y añade las etiquetas, y lo nuevo espera en Sin clasificar hasta que decida. Esto requiere más esfuerzo. A cambio, la estructura es la que usted eligió y es predecible.</p>
        <p>Si quiere ayuda, puede <Link href={path("/help/ai-agents#connect")}>conectar un agente de IA</Link> como Claude Code o Codex. Puede buscar en su biblioteca y sugerir etiquetas o colecciones. De forma predeterminada, sus cambios esperan su revisión. Lo que el agente lee se envía a su proveedor de IA.</p>
      </section>
      <section id="search">
        <h2>Búsqueda e imágenes</h2>
        <p>mymind describe una búsqueda por palabra clave, color, marca o fecha. Student of Life y Mastermind incluyen reconocimiento de texto en imágenes.</p>
        <p>Keepall busca en títulos, notas, etiquetas, artículos guardados, el contenido de los documentos y el texto reconocido en imágenes. Leer texto reconoce texto en inglés en una captura en su dispositivo, sin subir la imagen. Después de Extraer paleta, puede buscar imágenes por color, por ejemplo color:red. Consulte la <Link href={path("/help/search#colors")}>guía de búsqueda</Link>.</p>
        <figure className="kb-figure">
          <Image src={searchImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Búsqueda de field notes en Keepall que encuentra un título, un archivo Markdown, texto reconocido en una imagen y el contenido de un PDF" />
          <figcaption>Una sola búsqueda encuentra palabras en títulos, contenido de archivos y texto leído de una imagen.</figcaption>
        </figure>
        <p>En Keepall, el reconocimiento de texto y el análisis de color empiezan solo cuando usted los elige para una imagen. No son automáticos.</p>
      </section>
      <section id="storage">
        <h2>Dónde se guardan sus elementos</h2>
        <p>mymind es un servicio con cuenta que se sincroniza entre dispositivos. Ofrece aplicaciones para iPhone, Android y macOS, y extensiones para Chrome, Brave, Edge y Safari. Su manifiesto promete que no habrá anuncios ni colaboración.</p>
        <p>Keepall guarda la biblioteca en su navegador, en un solo dispositivo, sin cuenta. Cada navegador y dispositivo tiene su propia biblioteca, y no hay sincronización automática. La <a href={CHROME_EXTENSION_URL}>extensión de Chrome</a> funciona en computadoras. En un teléfono, usted abre Keepall en el navegador o <Link href={path("/help/install-keepall#choose")}>lo añade a la pantalla de inicio</Link>.</p>
        <p>Como la biblioteca está en su dispositivo, las copias de seguridad le corresponden a usted. Exportar copia de seguridad, en Configuración, descarga un archivo con sus elementos y archivos multimedia. La <Link href={path("/help/storage-and-backups#download")}>guía de copias de seguridad</Link> explica cómo guardar una copia en otro lugar.</p>
      </section>
      <section id="price">
        <h2>Precio</h2>
        <p>Keepall es gratuito.</p>
        <p>mymind muestra cuatro planes en su página de precios. The Bookmarker cuesta 4,99 US$ al mes, sin funciones de IA. Student of Life cuesta 7,99 US$ al mes o 79 US$ al año. Mastermind cuesta 12,99 US$ al mes o 129 US$ al año. Los tres primeros no tienen límite de tarjetas. Un cuarto plan, Newton, figura como todavía no disponible. Consulte la <a href="https://mymind.com/pricing">página de precios</a> para ver los detalles actuales.</p>
      </section>
      <section id="move">
        <h2>Pasar de mymind a Keepall</h2>
        <p>La <a href="https://mymind.helpscoutdocs.com/article/18-can-i-export">exportación de mymind</a> se inicia desde su página de cuenta, en Chrome o Edge para computadora. Guarda sus imágenes y PDF como archivos en la carpeta que usted elija. Sus notas, citas, enlaces y resaltados van a un solo archivo, cards.csv.</p>
        <ol>
          <li>Exporte su mind a una carpeta nueva y vacía.</li>
          <li>En Keepall, elija Guardar elemento, luego Importación en lote e Importar carpeta.</li>
          <li>Seleccione la carpeta exportada y elija Guardar.</li>
        </ol>
        <p>Keepall importa las imágenes y los PDF. No puede importar cards.csv, así que los enlaces y las notas de ese archivo deben guardarse de nuevo. La <Link href={path("/help/import#images")}>guía de importación</Link> explica cómo importar carpetas.</p>
      </section>
      <section id="choose">
        <h2>Cuál elegir</h2>
        <p>Elija mymind si quiere que un plan con IA ordene y etiquete lo que guarda, usa un iPhone o un teléfono Android tanto como una computadora, o quiere los resúmenes con IA de Mastermind.</p>
        <p>Elija Keepall si prefiere organizar su propia biblioteca, trabaja sobre todo en una computadora y la quiere gratuita y en su dispositivo.</p>
        <Link href="/" className="ka-button">Abrir su biblioteca</Link>
      </section>
    </>
  ),
};
