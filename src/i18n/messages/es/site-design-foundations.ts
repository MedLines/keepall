import type { CatalogueOf } from "../en";
import type { siteDesignFoundationsMessages as english } from "../en/site-design-foundations";

/** Spanish text for ../en/site-design-foundations.ts, key for key. The design site renders in English for now. */
export const siteDesignFoundationsMessages: CatalogueOf<typeof english> = {
  brand: {
    lede: "El símbolo y el logotipo de Keepall, tal como los dibujan la app y el sitio web.",
    wordmark: "keepall",
    sections: {
      wordmark: { title: "Logotipo", description: "El símbolo junto al nombre, en Inter Semibold minúscula con espaciado ajustado. Las cabeceras del sitio muestran el símbolo a 32 px." },
      mark: { title: "Símbolo", description: "Tres capas apiladas. Cuando el enlace que lo rodea recibe el puntero o el foco, las capas superior e inferior se separan 3 px." },
      appIcons: { title: "Iconos de la app", description: "Los iconos que enumera el manifiesto de instalación. El icono adaptable va sobre un fondo oscuro con margen para el recorte de la plataforma." },
      colors: { title: "Colores del símbolo", description: "El relleno de cada capa, leído de los archivos SVG del símbolo." },
    },
    anyIcon: "Uso general · {size}",
    maskableIcon: "Adaptable · {size}",
    layers: {
      bottom: "Capa inferior",
      middle: "Capa intermedia",
      top: "Capa superior",
    },
  },
  radius: {
    lede: "Los radios de esquina crecen desde los controles pequeños hasta el panel de la biblioteca. Botones, elementos de menú e interruptores son píldoras y no usan ninguno.",
    sections: {
      scale: { title: "Escala", description: "Cada token de radio, del más pequeño al más grande." },
      shape: { title: "Forma de esquina", description: "Donde el navegador admite corner-shape, las esquinas se suavizan en lugar de ser redondas. Los demás navegadores dibujan esquinas redondas." },
    },
    tokens: {
      "control-xs": "Control muy pequeño",
      "control-sm": "Control pequeño",
      "control-md": "Control mediano",
      "control-lg": "Control grande",
      "control-xl": "Control muy grande",
      input: "Campo",
      panel: "Panel",
      "library-panel": "Panel de la biblioteca",
      card: "Tarjeta",
    },
    withCornerShape: "Con forma de esquina",
    withoutCornerShape: "Sin ella",
    shapes: {
      control: "Píldoras: botones, elementos de menú, interruptores y filas de la barra lateral",
      panel: "Paneles: el panel de la biblioteca, las tarjetas y sus medios",
    },
  },
  shadows: {
    lede: "Las sombras separan una superficie del fondo. El color de cada capa es un token por tema, más profundo en el tema oscuro.",
    sections: {
      elevation: { title: "Elevación", description: "Cada token de sombra sobre una superficie, en el tema claro y en el oscuro." },
    },
    tokens: {
      edge: "Borde",
      "thumbnail-edge": "Borde de miniatura",
      card: "Tarjeta",
      "action-primary": "Acción principal",
      "action-primary-hover": "Acción principal al pasar el puntero",
      panel: "Panel",
      menu: "Menú",
      inspect: "Inspector",
      image: "Imagen",
    },
  },
  motion: {
    lede: "Resortes para lo que se abre y se cierra, duraciones cortas para pulsaciones y apariciones. Con el movimiento reducido, los elementos aparecen con un fundido en su sitio en lugar de moverse.",
    sections: {
      tiers: { title: "Niveles de resorte", description: "Los tres resortes de uiMotion. Cada uno se cierra más rápido de lo que se abre. Reproducir hace avanzar un nivel, y otra vez lo hace volver." },
      timings: { title: "Duraciones", description: "Duraciones fijas para transiciones CSS fuera de los niveles de resorte." },
      easing: { title: "Curva", description: "La curva común de las transiciones CSS." },
    },
    tiers: {
      fast: { name: "Rápido", use: "Menús y ventanas emergentes", play: "Reproducir rápido" },
      moderate: { name: "Moderado", use: "Paneles laterales", play: "Reproducir moderado" },
      slow: { name: "Lento", use: "Diálogos", play: "Reproducir lento" },
    },
    tierDetail: "{enter} ms al entrar · {exit} ms al salir · rebote {bounce}",
    durations: {
      quick: "Rápida: pulsaciones y fundidos breves",
      glide: "Deslizamiento: indicadores y apariciones",
      flourish: "Floritura: logotipo, ilustraciones de carpeta y ajustes",
    },
    delays: {
      placeholder: "Espera del marcador: antes de que aparezca un marcador de carga",
    },
    easings: {
      standard: "Estándar",
    },
  },
  icons: {
    lede: "Glifos de Hugeicons, cada uno envuelto en un componente con nombre para que el conjunto siga cerrado. Un glifo que falta se añade al conjunto, nunca se importa directamente de Hugeicons.",
    sections: {
      set: { title: "El conjunto", description: "Cada icono se muestra a {size} px con un trazo de {stroke} y queda oculto a las tecnologías de asistencia, así que el control que lo rodea lleva el nombre." },
      direction: { title: "De derecha a izquierda", description: "Los iconos que apuntan a lo largo de la línea se reflejan en un diseño de derecha a izquierda. Los demás mantienen su dirección, incluidos reproducir, retroceder y la flecha de enlace externo." },
      files: { title: "Tipos de archivo", description: "Los tipos de archivo tienen su propio icono, dibujado por formato." },
    },
    mirrors: "Se refleja",
    leftToRight: "De izquierda a derecha",
    rightToLeft: "De derecha a izquierda",
    documentIconLink: "Ver Icono de documento",
  },
  type: {
    lede: "Inter para todo, con una fuente árabe del sistema para la escritura árabe. Once tamaños y tres pesos cubren la interfaz.",
    sections: {
      families: { title: "Familias", description: "Cada familia con su pila completa, la primera opción primero." },
      scale: { title: "Escala", description: "Cada tamaño que usa la interfaz, del más pequeño al más grande. El contenido de lectura largo mantiene su propia escala relativa." },
      weights: { title: "Pesos", description: "Regular para el texto, medio para etiquetas y títulos de fila, seminegrita para los títulos." },
      tracking: { title: "Espaciado", description: "El espaciado entre letras para títulos y etiquetas pequeñas en mayúsculas." },
    },
    families: {
      sans: "Sans",
      mono: "Mono",
    },
    specimen: "Aa",
    alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789",
    arabicSample: "مكتبة شخصية لكل ما تحفظه",
    sample: "Guarda los enlaces, notas y archivos que merece la pena volver a encontrar.",
    steps: {
      "2xs": "Etiquetas de grupo y atajos",
      meta: "Recuentos y código en línea",
      xs: "Pies, detalles e insignias",
      compact: "Detalles de panel",
      sm: "Texto y controles",
      md: "Campos de búsqueda",
      base: "Botones grandes y títulos de elemento",
      xl: "Títulos de diálogo",
      heading: "Títulos de página",
      "2xl": "Título de la biblioteca en el móvil",
      display: "Título de la biblioteca en pantallas anchas",
    },
    weights: {
      normal: "Regular",
      medium: "Medio",
      semibold: "Seminegrita",
    },
    tracking: {
      heading: "Títulos",
      eyebrow: "Antetítulos",
    },
    trackingSample: "Lista de lectura",
  },
};
