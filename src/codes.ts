// Códigos IRCC (base64) de cada tecla del control.
// Fuente: tabla de https://github.com/cmos486/Bravia-REST-API (COMMANDS.md), verificada
// contra la lista real de una KD-55X755F (Izquierda y Derecha salen de ahí, no de esa tabla).
// Si alguna tecla hace otra cosa, el "Diagnóstico" de la app te dice qué códigos
// tiene realmente tu TV (getRemoteControllerInfo).
export const KEYS = {
  // Básico
  power: 'AAAAAQAAAAEAAAAVAw==',
  input: 'AAAAAQAAAAEAAAAlAw==',
  mute: 'AAAAAQAAAAEAAAAUAw==',
  volUp: 'AAAAAQAAAAEAAAASAw==',
  volDown: 'AAAAAQAAAAEAAAATAw==',
  chUp: 'AAAAAQAAAAEAAAAQAw==',
  chDown: 'AAAAAQAAAAEAAAARAw==',
  // Cruceta y navegación
  up: 'AAAAAQAAAAEAAAB0Aw==',
  down: 'AAAAAQAAAAEAAAB1Aw==',
  left: 'AAAAAQAAAAEAAAA0Aw==',
  right: 'AAAAAQAAAAEAAAAzAw==',
  enter: 'AAAAAQAAAAEAAABlAw==',
  back: 'AAAAAgAAAJcAAAAjAw==',
  home: 'AAAAAQAAAAEAAABgAw==',
  options: 'AAAAAgAAAJcAAAA2Aw==',
  exit: 'AAAAAQAAAAEAAABjAw==',
  // Números
  num0: 'AAAAAQAAAAEAAAAJAw==',
  num1: 'AAAAAQAAAAEAAAAAAw==',
  num2: 'AAAAAQAAAAEAAAABAw==',
  num3: 'AAAAAQAAAAEAAAACAw==',
  num4: 'AAAAAQAAAAEAAAADAw==',
  num5: 'AAAAAQAAAAEAAAAEAw==',
  num6: 'AAAAAQAAAAEAAAAFAw==',
  num7: 'AAAAAQAAAAEAAAAGAw==',
  num8: 'AAAAAQAAAAEAAAAHAw==',
  num9: 'AAAAAQAAAAEAAAAIAw==',
  // Colores
  red: 'AAAAAgAAAJcAAAAlAw==',
  green: 'AAAAAgAAAJcAAAAmAw==',
  yellow: 'AAAAAgAAAJcAAAAnAw==',
  blue: 'AAAAAgAAAJcAAAAkAw==',
  // Reproducción
  rewind: 'AAAAAgAAAJcAAAAbAw==',
  play: 'AAAAAgAAAJcAAAAaAw==',
  pause: 'AAAAAgAAAJcAAAAZAw==',
  forward: 'AAAAAgAAAJcAAAAcAw==',
  stop: 'AAAAAgAAAJcAAAAYAw==',
  // Accesos y menús
  guide: 'AAAAAgAAAKQAAABbAw==',
  info: 'AAAAAQAAAAEAAAA6Aw==',
  subtitle: 'AAAAAgAAAJcAAAAoAw==',
  tv: 'AAAAAQAAAAEAAAAkAw==',
  hdmi1: 'AAAAAgAAABoAAABaAw==',
  hdmi2: 'AAAAAgAAABoAAABbAw==',
  hdmi3: 'AAAAAgAAABoAAABcAw==',
  hdmi4: 'AAAAAgAAABoAAABdAw==',
  netflix: 'AAAAAgAAABoAAAB8Aw==',
  youtube: 'AAAAAgAAAMQAAABHAw==',
  jump: 'AAAAAQAAAAEAAAA7Aw==',
  picOff: 'AAAAAQAAAAEAAAA+Aw==',
} as const

export type KeyName = keyof typeof KEYS
