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
  safeMode: "Safe mode",
  restored: "Something changed in Steam: its own top bar is back.",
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
  safeMode: "Modo seguro",
  restored: "Algo cambió en Steam: volvió su barra original.",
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
