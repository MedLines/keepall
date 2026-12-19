import Image from "next/image";
import collectionImage from "../../../../../public/marketing/app-collection.webp";
import Link from "next/link";
import type { BlogArticleContent } from "../blog-article";
import { CHROME_EXTENSION_URL } from "../../help/guides";

/** Spanish translation of ./article.tsx, mapped in ../articles.ts. */
export const article: BlogArticleContent = {
  title: "Keepall o Are.na: una red compartida de canales o una biblioteca privada en su dispositivo",
  description: "En qué se diferencian Keepall y Are.na para diseñadores que reúnen referencias visuales: comunidad, búsqueda, almacenamiento, precio y cómo trasladar sus bloques.",
  eyebrow: "Comparación",
  readTime: "6 min de lectura",
  contents: [
    { href: "#model", label: "Dos ideas de una biblioteca de referencias" },
    { href: "#arena", label: "En qué es mejor Are.na" },
    { href: "#keepall", label: "Qué hace Keepall de otra forma" },
    { href: "#price", label: "Precio" },
    { href: "#move", label: "Pasar de Are.na a Keepall" },
    { href: "#choose", label: "Cuál elegir" },
  ],
  body: (path) => (
    <>
      <section>
        <h2>Los dos reúnen referencias. Solo uno es una red.</h2>
        <p>Muchos diseñadores guardan sus referencias en Are.na. Las imágenes, los enlaces, las notas y los archivos van a canales, y otras personas pueden verlos y conectarlos.</p>
        <p>Keepall es una biblioteca personal. Guarda sus referencias en su navegador, en un solo dispositivo, sin cuenta, y nadie más las ve.</p>
        <p>Esta comparación se basa en el sitio web y las páginas de ayuda de Are.na tal como estaban en diciembre de 2026. Revise sus páginas antes de decidir.</p>
      </section>
      <section id="model">
        <h2>Dos ideas de una biblioteca de referencias</h2>
        <p>En Are.na, cada cosa que guarda es un bloque, y los bloques viven en canales. Un canal puede ser privado, cerrado o abierto. Los canales privados solo los ven usted y sus colaboradores. Los canales cerrados los ve todo el mundo, pero solo usted y sus colaboradores pueden añadir contenido. En un canal abierto puede añadir cualquier persona con cuenta.</p>
        <p>Cuando encuentra en Are.na un bloque que encaja en uno de sus canales, lo conecta. Así, el mismo material puede estar en varios contextos, suyos y de otras personas. Are.na llama a esto conexiones.</p>
        <p>Keepall tiene colecciones y etiquetas. Un elemento pertenece a una colección y puede tener varias etiquetas. No se comparte nada, y no hay otros usuarios que encontrar.</p>
        <figure className="kb-figure">
          <Image src={collectionImage} width={2880} height={1720} sizes="(max-width: 824px) calc(100vw - 64px), 760px" alt="La colección Design Inspiration de Keepall con referencias de diseño, tipografía y fotografías de habitaciones guardadas en una cuadrícula" />
          <figcaption>Una colección de referencias de diseño en Keepall. Se guarda en este navegador y solo usted puede verla.</figcaption>
        </figure>
      </section>
      <section id="arena">
        <h2>En qué es mejor Are.na</h2>
        <ul>
          <li><strong>Comunidad.</strong> Puede buscar en sus propios canales, en su red o en todo Are.na. Descubrir los canales de otras personas es una parte importante de cómo lo usan los diseñadores. Are.na también publica una sección editorial con ensayos y entrevistas.</li>
          <li><strong>Conexiones.</strong> Puede conectar a sus propios canales bloques que otras personas guardaron. Keepall no tiene nada parecido.</li>
          <li><strong>Colaboración.</strong> Puede añadir colaboradores a un canal, y los grupos pueden tener canales propios. Keepall no permite compartir.</li>
          <li><strong>Dispositivos.</strong> Are.na es un servicio con cuenta, así que sus canales están en cada dispositivo donde inicie sesión. Ofrece aplicaciones para iOS y Android y una extensión de navegador. Keepall tiene una biblioteca por navegador y no sincroniza.</li>
          <li><strong>Un portafolio público de su gusto.</strong> Los canales cerrados y abiertos los ve todo el mundo. Si quiere que otras personas vean lo que reúne, Are.na lo permite. Keepall no publica nada.</li>
        </ul>
        <p>Are.na dice que no tiene anuncios ni recomendaciones personalizadas. Sus miembros lo financian con planes de pago.</p>
      </section>
      <section id="keepall">
        <h2>Qué hace Keepall de otra forma</h2>
        <ul>
          <li><strong>Sin cuenta.</strong> Abra Keepall y empiece a guardar. La biblioteca se queda en el almacenamiento de su navegador, en este dispositivo.</li>
          <li><strong>Herramientas de imagen en el dispositivo.</strong> Extraer paleta toma hasta seis colores de una imagen. Puede copiar un código hexadecimal o buscar sus imágenes por color, por ejemplo color:#FF5A1F. Leer texto reconoce texto en inglés en una captura sin subirla. Consulte la <Link href={path("/help/images-and-videos#palette")}>guía de imágenes</Link>.</li>
          <li><strong>Búsqueda dentro de lo guardado.</strong> La búsqueda incluye títulos, sus notas, etiquetas, pies de foto, direcciones de origen, el texto de los PDF y de los archivos Markdown, el texto reconocido en imágenes y los artículos que guardó para leer sin conexión. Consulte la <Link href={path("/help/search#words")}>guía de búsqueda</Link>.</li>
          <li><strong>Sin conexión.</strong> Cuando la app está en caché, puede explorar, buscar y leer sus referencias sin conexión.</li>
          <li><strong>Agentes de IA.</strong> Puede <Link href={path("/help/ai-agents#connect")}>conectar un agente</Link> como Claude Code o Codex. Puede buscar en sus referencias, ver las imágenes y sugerir etiquetas o colecciones para que usted las revise. Las solicitudes pasan por el relé de Keepall cifradas de extremo a extremo. Lo que el agente lee se envía a su proveedor de IA.</li>
        </ul>
        <p>Como la biblioteca está en su dispositivo, las copias de seguridad le corresponden a usted. Exportar copia de seguridad, en Configuración, descarga un archivo con sus elementos e imágenes. La <Link href={path("/help/storage-and-backups#download")}>guía de copias de seguridad</Link> explica cómo hacerlo.</p>
      </section>
      <section id="price">
        <h2>Precio</h2>
        <p>Keepall es gratuito y no tiene plan de pago.</p>
        <p>Según sus páginas de ayuda, el plan gratuito Guest de Are.na permite hasta 200 conexiones. Premium cuesta 7 US$ al mes o 70 US$ al año. Añade bloques ilimitados, un modo de lectura para los bloques de enlace, búsqueda de texto completo en ese texto y una vista de tabla. Plus Plus cuesta 150 US$ al año y está pensado para un uso intensivo. Consulte <a href="https://www.are.na">are.na</a> para ver los detalles actuales.</p>
      </section>
      <section id="move">
        <h2>Pasar de Are.na a Keepall</h2>
        <p>Las páginas de ayuda de Are.na dicen que puede descargar un canal desde su menú More con Download channel. No describen qué contiene la descarga, así que revise los archivos antes de borrar nada.</p>
        <ol>
          <li>Descargue un canal y ponga los archivos que quiera en una carpeta nueva.</li>
          <li>En Keepall, elija Guardar elemento, luego Importación en lote e Importar carpeta.</li>
          <li>Seleccione la carpeta. Su nombre pasa a ser el de la colección. Elija Guardar.</li>
        </ol>
        <p>Keepall importa imágenes, videos MP4 y WebM, PDF y archivos Markdown y de texto. Los enlaces deben guardarse de nuevo, por ejemplo con la <a href={CHROME_EXTENSION_URL}>extensión de Chrome</a>. La <Link href={path("/help/import#images")}>guía de importación</Link> explica cómo importar carpetas.</p>
      </section>
      <section id="choose">
        <h2>Cuál elegir</h2>
        <p>Elija Are.na si quiere encontrar referencias a través de otras personas, compartir canales, trabajar con colaboradores o acceder a su colección desde el teléfono.</p>
        <p>Elija Keepall si sus referencias son solo para usted, las quiere en su propio dispositivo sin cuenta y quiere buscarlas por color, por sus notas o por el texto de una captura. También puede usar los dos: Are.na para la investigación pública y Keepall para el trabajo privado de cada proyecto.</p>
        <Link href="/" className="ka-button">Abrir su biblioteca</Link>
      </section>
    </>
  ),
};
