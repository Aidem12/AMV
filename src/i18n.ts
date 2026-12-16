// Spanish when Steam is in Spanish, English otherwise. Few words: the interface explains itself.

const en = {
  enabled: "AMV",
  topBar: "Top bar",
  clock: "Clock",
  battery: "Battery",
  batteryPercent: "Battery percentage",
  wifi: "Wi-Fi",
  waves: "Waves",
  avatar: "Profile picture",
  autoContrast: "Automatic contrast",
  menus: "Glass menus",
  pages: "Home and games",
  safeMode: "Safe mode",
  restored: "Something changed in Steam: that part has its own look back.",
  retry: "Try again",
  menuEntries: "Menu options",
  steamMenu: "STEAM menu",
  quickAccess: "Quick Access",
  quickPlugins: "Plugins in Quick Access",
  main: {
    home: "Home", library: "Library", store: "Store", chat: "Friends & chat",
    media: "Media", downloads: "Downloads", settings: "Settings", power: "Power",
  } as Record<string, string>,
  quick: {
    "0": "Notifications", "3": "Friends", "4": "Quick settings", "5": "Performance", "7": "Soundtracks", "6": "Help",
  } as Record<string, string>,
};

const es: typeof en = {
  enabled: "AMV",
  topBar: "Barra superior",
  clock: "Hora",
  battery: "Batería",
  batteryPercent: "Porcentaje de batería",
  wifi: "Wi-Fi",
  waves: "Waves",
  avatar: "Foto de perfil",
  autoContrast: "Contraste automático",
  menus: "Menús de vidrio",
  pages: "Inicio y juegos",
  safeMode: "Modo seguro",
  restored: "Algo cambió en Steam: esa parte volvió a su diseño original.",
  retry: "Reintentar",
  menuEntries: "Opciones de los menús",
  steamMenu: "Menú STEAM",
  quickAccess: "Acceso rápido",
  quickPlugins: "Plugins en acceso rápido",
  main: {
    home: "Inicio", library: "Biblioteca", store: "Tienda", chat: "Amigos y chat",
    media: "Multimedia", downloads: "Descargas", settings: "Configuraciones", power: "Encender/Apagar",
  },
  quick: {
    "0": "Notificaciones", "3": "Amigos", "4": "Configuraciones rápidas", "5": "Rendimiento", "7": "Bandas sonoras", "6": "Ayuda",
  },
};

export type Strings = typeof en;

export function strings(): Strings {
  try {
    const language = (navigator.language || "").toLowerCase();
    return language.startsWith("es") ? es : en;
  } catch {
    return en;
  }
}
