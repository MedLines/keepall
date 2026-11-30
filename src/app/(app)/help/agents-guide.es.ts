import agentsSettingsImage from "../../../../public/help/agents-settings.webp";
import type { Guide } from "./guides";

/** The AI agents guide in Spanish, section for section with ./agents-guide.ts. */
export const agentsGuide: Guide = {
  slug: "ai-agents", category: "Usar con IA", title: "Usar Keepall con agentes de IA",
  summary: "Deje que Claude Code, Codex, OpenCode u otro agente busque en su biblioteca y sugiera cómo organizarla, o entréguele un paquete de contexto.", minutes: "4 min de lectura",
  sections: [
    {
      id: "connect",
      title: "Conectar un agente",
      paragraphs: [
        "Un agente conectado puede buscar en su biblioteca, leer los elementos completos y ver las imágenes guardadas. Según lo que usted permita, también puede etiquetar, añadir notas, mover elementos entre colecciones, cambiar el nombre de colecciones, mover elementos a la papelera y guardar enlaces, notas y archivos nuevos.",
        "Los agentes guardan lo mismo que usted: enlaces, notas en texto sin formato o Markdown, imágenes y galerías, videos MP4 y WebM, PDF y archivos Markdown o de texto, con los mismos límites de tamaño que Añadir archivos. Los archivos pueden venir de la computadora del agente o de una dirección web.",
        "Keepall prepara un único paso de configuración para cada agente. El agente ejecuta el conector de Keepall con npx, así que necesita Node.js 22 o posterior en esa computadora. No tiene que instalar nada más.",
      ],
      steps: [
        "En Keepall, abra Configuración y luego Agentes.",
        "En Conectar un agente, elija Claude Code, Codex, OpenCode, Claude Desktop u Otro agente.",
        "Elija qué puede hacer y luego seleccione Crear la configuración.",
        "Seleccione Copiar y pegue la configuración donde se le indica: un comando de terminal o el archivo de configuración de su agente.",
        "Reinicie el agente y pídale que busque en Keepall.",
      ],
      note: "La configuración contiene una clave de su biblioteca. No la comparta.",
      visual: { kind: "image", src: agentsSettingsImage.src, width: agentsSettingsImage.width, height: agentsSettingsImage.height, alt: "Conectar un agente en la configuración de Keepall, con las opciones de agente, las opciones de acceso y Crear la configuración", caption: "Elija el agente y qué puede hacer. Keepall prepara la configuración para pegar." },
      links: [{ label: "Abrir la configuración de Agentes", href: "/settings#agents-connect-heading" }],
    },
    {
      id: "access",
      title: "Elegir qué puede hacer un agente",
      paragraphs: [
        "Solo lectura permite al agente buscar y leer su biblioteca, incluidas las imágenes. No puede cambiar nada.",
        "Sugerir cambios es la opción predeterminada. Los cambios del agente esperan a que usted los revise, y no cambia nada hasta que los aplique.",
        "Hacer cambios aplica de inmediato los cambios pequeños. Los cambios en más de 10 elementos siguen esperando a su revisión.",
        "Puede cambiar el acceso de un agente en cualquier momento en Agentes conectados.",
      ],
    },
    {
      id: "review",
      title: "Revisar las sugerencias",
      paragraphs: [
        "Cuando un agente sugiere cambios, Revisión de agentes, en la barra lateral, muestra un recuento. Con Keepall Capture, el icono de la barra de herramientas también lo muestra.",
        "Revisión de agentes muestra cada elemento sugerido como una ficha de la biblioteca, incluidas las notas y los archivos nuevos que aún no se han guardado. Abra uno para ver el elemento y el motivo del agente. Acepte la sugerencia, cambie antes la colección o las etiquetas, u omítala. Con un elemento nuevo, Guardar en la biblioteca lo guarda y No guardar lo deja fuera.",
      ],
      steps: [
        "Seleccione Revisión de agentes en la barra lateral.",
        "Seleccione un elemento o Revisar uno por uno.",
        "Acepte, cambie u omita cada sugerencia.",
        "O elija Aplicar el resto como se sugirió, o Rechazar el resto.",
      ],
    },
    {
      id: "undo",
      title: "Deshacer los cambios de un agente",
      paragraphs: [
        "Keepall guarda una copia de todo lo que toca un cambio de un agente. Cambios recientes, en Configuración, Agentes, muestra lo que hizo cada agente, de lo más reciente a lo más antiguo.",
        "Deshacer recupera la copia que guardó Keepall. Lo que usted haya editado después del cambio del agente se queda como lo dejó.",
        "Si las copias de seguridad en carpeta están activadas, al aplicar sugerencias primero se guarda una copia de seguridad.",
      ],
      links: [{ label: "Configurar las copias de seguridad en carpeta", href: "/help/storage-and-backups" }],
    },
    {
      id: "reach",
      title: "Cuándo puede un agente acceder a su biblioteca",
      paragraphs: [
        "Su biblioteca vive en su navegador, así que es el navegador quien responde al agente. Con Keepall Capture instalado, los agentes acceden a su biblioteca siempre que Chrome esté abierto. Sin la extensión, deje una pestaña de Keepall abierta.",
        "Si el agente dice que no puede conectar con Keepall, abra Keepall en Chrome y vuelva a pedírselo.",
      ],
      links: [{ label: "Instalar Keepall Capture", href: "/help/chrome-capture" }],
    },
    {
      id: "privacy",
      title: "Qué reciben el relé y el agente",
      paragraphs: [
        "Las solicitudes y las respuestas van cifradas de extremo a extremo entre su navegador y la computadora del agente. El relé de Keepall las transmite sin poder leerlas.",
        "Lo que lee un agente sale de su navegador. Normalmente el agente lo envía a su proveedor de IA, según las prácticas de privacidad de ese proveedor.",
        "Para revocar la clave de un agente, seleccione Desconectar en Agentes conectados.",
      ],
      links: [{ label: "Detalles de privacidad", href: "/privacy#agents" }],
    },
    {
      id: "context-pack",
      title: "Exportar un paquete de contexto en su lugar",
      paragraphs: [
        "Un paquete de contexto es un archivo ZIP para que un agente lo lea, sin conexión. Tiene una ficha en Markdown por cada elemento, un manifiesto y, si lo elige, los archivos originales.",
        "Exporte los resultados actuales con Exportar en la barra de herramientas de la biblioteca, o exporte los elementos seleccionados desde la barra de selección. Antes de descargar, verá el número de elementos y una estimación del tamaño del texto.",
      ],
      steps: [
        "Busque o filtre hasta tener los elementos que quiere, o selecciónelos.",
        "Seleccione Exportar, ponga nombre al paquete y elija Incluir archivos o Solo texto.",
        "Descomprímalo en su proyecto, por ejemplo en references/.",
        "Copie la línea que ofrece Keepall en el AGENTS.md de su proyecto para que los agentes sepan dónde buscar.",
      ],
    },
  ],
  action: { label: "Conectar un agente", href: "/settings#agents-connect-heading" },
};
