# Unicontrol

Control remoto web para TVs Sony Bravia (Android TV) que funciona dentro de tu red WiFi. Desde el celular, la tablet o la computadora abres una dirección local y controlas la TV: encendido, volumen, canales, cruceta, números, reproducción, accesos directos y lista de canales con favoritos.

No necesitas el control remoto físico ni internet. Un pequeño servidor Node reenvía los comandos a la TV dentro de tu red local.

## Características

- **Control completo**: encendido (con Wake-on-LAN), volumen, silencio, canal, cruceta con OK, números, Atrás, Inicio, Entrada, Opciones y reproducción.
- **Accesos configurables**: 8 accesos (Netflix, YouTube, HDMI 1–4, Antena, Subtítulos, etc.) que eliges en *Ajustes → Accesos*.
- **Canales y favoritos**: lista de canales de antena con búsqueda y favoritos en la parte superior.
- **Reproduciendo ahora**: tarjeta que muestra el canal o la app que está en pantalla.
- **Vinculación con PIN**: la TV muestra un PIN de 4 dígitos y la web lo usa una sola vez; no necesitas escribir claves en archivos.
- **Diagnóstico de conexión**: revisa que la TV responda, las teclas que reconoce y los puertos de Android TV Remote y Cast.
- **Modo claro y oscuro** (oscuro por defecto), tres estilos de diseño (clásico, compacto y suave) y diseño adaptado a celular, tablet y laptop.
- **Sonido de botones** opcional, con cinco efectos para elegir.
- **Iconos de Material Symbols**, sin depender de internet.

## Requisitos

- Node.js 20 o superior (probado con Node 24).
- Una TV Sony Bravia con Android TV y la computadora en la **misma red WiFi**.

## 1. Preparar la TV (una sola vez)

En la TV:

1. **Ajustes → Red → Configuración de red doméstica → Control IP**
   - *Autenticación*: **Normal y Clave precompartida**. Puedes dejarla así aunque luego vincules con PIN.
   - *Control IP simple*: **Activado**.
2. **Ajustes → Red → Configuración de dispositivos remotos → Encender remotamente** (Wake-on-LAN), si quieres usar el botón *Encender* desde la web. Anota la **dirección MAC** (Ajustes → Red → Ver estado de la red).
3. Dale a la TV una **IP fija** en tu router (reserva DHCP) para que no cambie. Anota su IP, por ejemplo `192.168.1.50`.

## 2. Instalar y configurar

```bash
npm install
copy config.example.json config.json    # en Windows (en Mac/Linux: cp)
```

Edita `config.json` con los datos de tu TV:

```json
{
  "tvIp": "192.168.1.50",
  "psk": "",
  "mac": "AA:BB:CC:DD:EE:FF",
  "port": 8080
}
```

- `tvIp`: la IP fija de la TV.
- `mac`: necesaria solo para el botón *Encender* (Wake-on-LAN).
- `psk`: opcional. Si lo dejas vacío, vincula la web con el PIN (ver siguiente paso).
- `port`: puerto de la web (8080 por defecto).

`config.json` y `pairing.json` no se suben a git (están en `.gitignore`): el primero guarda tus datos de red y el segundo la sesión con la TV.

### Vincular con PIN

1. Abre la web y ve a *Ajustes → Conexión → Vincular TV*.
2. La TV mostrará un PIN de 4 dígitos. Escríbelo en la web.
3. La web guarda la sesión en `pairing.json`. Con eso puedes ver canales y la app en pantalla.

## 3. Usarlo

```bash
npm run build
npm start
```

En Windows, `start.bat` hace lo mismo (y compila si hace falta). Crea un **acceso directo** a `start.bat` en el escritorio para abrirlo con doble clic.

Al arrancar verás en la consola las direcciones, por ejemplo `http://192.168.1.20:8080`. Ábrela desde cualquier dispositivo conectado a tu WiFi. En el celular puedes usar *Agregar a pantalla de inicio* para tenerla como app.

Si Windows pregunta por el firewall, permite el acceso a **redes privadas**.

> La web solo funciona mientras el servidor esté corriendo en tu computadora. Si la apagas, la web deja de responder.

## Desarrollo

```bash
npm start      # servidor (lee config.json)
npm run dev    # web con recarga en caliente; /api se reenvía al servidor en :8080
```

Comandos útiles:

| Comando         | Qué hace                                        |
| --------------- | ----------------------------------------------- |
| `npm run build` | Revisa tipos (TypeScript) y genera `dist/`.     |
| `npm run lint`  | Revisa el código con oxlint.                    |
| `npm start`     | Sirve `dist/` y reenvía los comandos a la TV.   |

## Estructura

```
server.mjs              Servidor Node sin dependencias: sirve dist/ y habla con la TV
src/
  api.ts                Cliente de la API de la TV (teclas, canales, estado, PIN)
  codes.ts              Códigos IRCC de cada tecla
  App.tsx               Pantalla principal, pestañas, tema y modales
  ControlView.tsx       Mando: cruceta, volumen, canal, números, accesos
  ChannelsView.tsx      Lista de canales, búsqueda y favoritos
  SettingsModal.tsx     Ajustes: apariencia, sonido, accesos, conexión
  ShortcutsModal.tsx    Editor de accesos
  PairModal.tsx         Vinculación con PIN
  Diagnostics.tsx       Diagnóstico de conexión
  buttonSounds.ts       Sonido de botones (button-sounds)
  press.tsx             Respuesta al toque: disparo en pointerdown y vibración
  bencho/               Componentes de Bencho UI (MIT, ver LICENSE-bencho.txt)
public/sounds/btn/      Sonidos de botones (incluidos, sin internet)
```

## Diagnóstico de conexión

El botón **Diagnóstico de conexión** (o `http://IP-del-PC:8080/api/diagnose`) prueba:

- Que la TV responda en la red.
- Que la clave PSK, si la usas, sea correcta y el Control IP esté activo.
- Modelo de la TV y su estado (encendida o en standby).
- Qué teclas IRCC reconoce la TV, comparadas con las de [src/codes.ts](src/codes.ts).
- Si tiene canales de antena.
- Si están abiertos los puertos de **Android TV Remote (6466)** y **Google Cast (8008)**.

## Códigos de teclas

Los códigos IRCC están en [src/codes.ts](src/codes.ts). Vienen de la tabla de [cmos486/Bravia-REST-API](https://github.com/cmos486/Bravia-REST-API/blob/main/COMMANDS.md) y coinciden con la documentación de Sony. Si alguna tecla hace otra cosa, el diagnóstico te dice cuáles no reconoce tu TV.

## Limitaciones conocidas

- La guía de programación (EPG) no tiene datos de horarios por red; el botón *Programación* abre la guía de la propia TV.
- La información de "Reproduciendo" requiere la vinculación con PIN. Si hay otra app abierta, la web lo indica.
- Solo se pueden controlar televisores Sony con Control IP en la red local.

## Proyectos de referencia

- [cmos486/Bravia-REST-API](https://github.com/cmos486/Bravia-REST-API): integración para Home Assistant con códigos IRCC, Wake-on-LAN y apps.
- [alanreid/bravia](https://github.com/alanreid/bravia): librería en Node.js para controlar Bravia.
- [breunigs/bravia-auth-and-remote](https://github.com/breunigs/bravia-auth-and-remote): scripts de shell para probar la autenticación y los comandos con `curl`.
- [joshwcomeau/button-sounds](https://github.com/joshwcomeau/button-sounds): sonidos de botones.
- [antonioparraga/braviarc](https://github.com/antonioparraga/braviarc): librería en Python.

## Próximos pasos

Ver [PENDIENTE.md](PENDIENTE.md): versión para Android (APK) con Tauri 2, para usar el mando sin tener la computadora encendida.

## Licencias

- Componentes de Bencho UI en `src/bencho/`: MIT, ver [LICENSE-bencho.txt](src/bencho/LICENSE-bencho.txt).
- Sonidos de `public/sounds/btn/`: de la librería button-sounds; revisa su licencia antes de redistribuir.

## Ejecutable de Windows (sin instalar Node)

Si no quieres usar la terminal, puedes generar un `unicontrol.exe`:

```bash
npm install
npm run build:exe
```

Se crea la carpeta `release/Unicontrol/` con `unicontrol.exe`, `dist/` y `config.example.json`. Copia `config.example.json` como `config.json`, pon la IP de tu TV y abre `unicontrol.exe`. Esa ventana es el servidor: déjala abierta. Para que arranque solo con Windows, crea un acceso directo a `unicontrol.exe` en la carpeta *Inicio* (Win+R → `shell:startup`).

El ejecutable no está firmado, así que Windows SmartScreen puede pedir confirmación la primera vez (*Más información → Ejecutar de todas formas*). La carpeta `release/` no se sube a git.
