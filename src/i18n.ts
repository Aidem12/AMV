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
