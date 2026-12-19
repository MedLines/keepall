import Image from "next/image";
import collectionsOverviewImage from "../../../../../public/marketing/app-collections-overview.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** Spanish translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Keepall o Milanote: tableros para un proyecto o una biblioteca para sus referencias",
  description: "En qué se diferencian Keepall y Milanote para diseñadores que reúnen referencias visuales: tableros, colaboración, búsqueda, uso sin conexión, precio y cómo trasladar su trabajo.",
  eyebrow: "Comparación",
  readTime: "6 min de lectura",
  contents: [
    { href: "#boards", label: "Tableros o una biblioteca" },
    { href: "#milanote", label: "En qué es mejor Milanote" },
    { href: "#keepall", label: "Qué hace Keepall de otra forma" },
    { href: "#price", label: "Precio" },
    { href: "#move", label: "Pasar de Milanote a Keepall" },
    { href: "#choose", label: "Cuál elegir" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Uno ordena ideas. El otro guarda lo que encuentra.</h2>
        <p>Milanote es una herramienta para organizar proyectos creativos. Usted coloca notas, imágenes, enlaces, archivos y bocetos en tableros, y comparte esos tableros con otras personas.</p>
        <p>Keepall es una biblioteca personal de referencias. Guarda imágenes, enlaces, notas, artículos guardados y documentos en su navegador, en un solo dispositivo, para que pueda volver a encontrarlos más tarde.</p>
        <p>Esta comparación se basa en el sitio web y las páginas de ayuda de Milanote tal como estaban en diciembre de 2026. Revise sus páginas antes de decidir.</p>
      </section>
      <section id="boards">
        <h2>Tableros o una biblioteca</h2>
        <p>En Milanote, usted coloca las cosas donde quiere en un tablero. Un tablero de inspiración puede mostrar imágenes, notas e ideas de color una junto a otra, con la disposición que usted elija. El tablero en sí es el trabajo.</p>
        <p>Keepall no tiene un tablero libre. Los elementos aparecen en una cuadrícula o una lista, agrupados por colecciones y etiquetas. Puede comparar referencias dentro de una colección, pero no puede colocarlas libremente.</p>
        <figure className="kb-figure">
          <Image src={collectionsOverviewImage} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="Vista general de las colecciones de Keepall con vistas previas de las carpetas Design Inspiration, Quiet spaces y Weekend projects" />
          <figcaption>Keepall agrupa las referencias en colecciones. Las muestra en una cuadrícula o una lista, no en un tablero.</figcaption>
        </figure>
      </section>
      <section id="milanote">
        <h2>En qué es mejor Milanote</h2>
        <ul>
          <li><strong>Disposición visual.</strong> Los tableros le permiten crear un tablero de inspiración o planificar un proyecto entero. Keepall no puede hacerlo.</li>
          <li><strong>Colaboración.</strong> Puede invitar a otras personas a editar, comentar o ver un tablero. El plan gratuito tiene tableros compartidos ilimitados. Keepall no permite compartir.</li>
          <li><strong>Dispositivos.</strong> Milanote es un servicio con cuenta, con aplicaciones móviles, una aplicación de escritorio y un recortador web. Sus tableros están en cada dispositivo donde inicie sesión. Keepall tiene una biblioteca por navegador y no sincroniza.</li>
          <li><strong>Exportar para presentar.</strong> Un tablero se exporta como PDF, PNG, documento de Word, Markdown o texto sin formato. También puede descargar sus imágenes y archivos en un ZIP.</li>
        </ul>
      </section>
      <section id="keepall">
        <h2>Qué hace Keepall de otra forma</h2>
        <ul>
          <li><strong>Sin cuenta y sin límite de elementos.</strong> Keepall no tiene límites de plan. Su navegador decide cuánto espacio puede usar la biblioteca, y Configuración muestra una estimación.</li>
          <li><strong>Búsqueda dentro de lo guardado.</strong> La búsqueda incluye títulos, sus notas, etiquetas, el texto de los PDF y de los archivos Markdown, el texto reconocido en imágenes y los artículos que guardó para leer sin conexión. Consulte la <Link href={path("/help/search#words")}>guía de búsqueda</Link>.</li>
          <li><strong>Herramientas de imagen en el dispositivo.</strong> Extraer paleta toma hasta seis colores de una imagen, y después puede buscar por color, por ejemplo color:blue. Leer texto reconoce texto en inglés en una captura sin subirla.</li>
          <li><strong>Sin conexión.</strong> Cuando la app está en caché, puede explorar, buscar y leer lo guardado sin conexión. La página de ayuda de Milanote dice que sus aplicaciones para teléfono necesitan conexión a internet para ver y editar tableros.</li>
          <li><strong>Agentes de IA.</strong> Puede <Link href={path("/help/ai-agents#connect")}>conectar un agente</Link> como Claude Code o Codex para buscar en sus referencias y sugerir etiquetas o colecciones. De forma predeterminada, sus cambios esperan su revisión. Las solicitudes pasan por el relé de Keepall cifradas de extremo a extremo.</li>
        </ul>
        <p>Como la biblioteca está en su dispositivo, las copias de seguridad le corresponden a usted. Exportar copia de seguridad, en Configuración, descarga un archivo con sus elementos e imágenes. Consulte la <Link href={path("/help/storage-and-backups#download")}>guía de copias de seguridad</Link>.</p>
      </section>
      <section id="price">
        <h2>Precio</h2>
        <p>Keepall es gratuito y no tiene plan de pago.</p>
        <p>El plan gratuito de Milanote incluye 100 notas, imágenes o enlaces, 10 archivos subidos y tableros compartidos ilimitados. El plan de pago cuesta 9,99 US$ por persona al mes con facturación anual, o 12,50 US$ con facturación mensual, sin límites de notas ni de subidas. Un plan para equipos figura a 49 US$ al mes con facturación anual. Consulte la <a href="https://milanote.com/plans">página de planes</a> para ver los detalles actuales.</p>
      </section>
      <section id="move">
        <h2>Pasar de Milanote a Keepall</h2>
        <p>La <a href="https://help.milanote.com/en/articles/111395-exporting-your-work">exportación de Milanote</a> se inicia desde el menú Export, arriba a la derecha de un tablero. Su tablero Home no se puede exportar.</p>
        <ol>
          <li>Abra un tablero y elija Generate ZIP en el menú Export. Milanote le envía un correo cuando el archivo está listo.</li>
          <li>Descomprima el archivo en una carpeta nueva y vacía.</li>
          <li>En Keepall, elija Guardar elemento, luego Importación en lote e Importar carpeta.</li>
          <li>Seleccione la carpeta y elija Guardar. Su nombre pasa a ser el de la colección.</li>
        </ol>
        <p>Para el texto de un tablero, expórtelo como Markdown. Keepall importa el archivo .md como un documento Markdown que puede leer y buscar. Los enlaces que contiene no se convierten en elementos de enlace separados, así que guarde de nuevo los que necesite, por ejemplo con la <a href={CHROME_EXTENSION_URL}>extensión de Chrome</a>. La <Link href={path("/help/import#images")}>guía de importación</Link> explica cómo importar carpetas.</p>
      </section>
      <section id="choose">
        <h2>Cuál elegir</h2>
        <p>Elija Milanote si necesita planificar un proyecto de forma visual, compartir tableros con clientes o trabajar en ellos con un equipo.</p>
        <p>Elija Keepall si quiere un lugar privado para guardar cada referencia que encuentra, buscarlas más tarde por sus notas, por color o por el texto de una imagen, y usarlo gratis y sin cuenta. También puede usar los dos: Keepall para reunir y Milanote para organizar un proyecto.</p>
        <Link href="/" className="ka-button">Abrir su biblioteca</Link>
      </section>
    </>
  ),
};
