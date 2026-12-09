# Pendiente

## Pasar la app a Android (Tauri 2 + Rust, APK)
- Instalar Rust (rustup), Android Studio con SDK y NDK.
- Crear proyecto Tauri 2 y mover la web actual (src/).
- Portar a comandos de Rust: IRCC, API REST, Wake-on-LAN, diagnóstico y vinculación por PIN (hoy en server.mjs).
- Pantalla de ajustes para IP, clave PSK y MAC (en el celular no hay config.json).
- Permitir HTTP en la red local en Android (la TV no usa HTTPS).
- Compilar APK de prueba y probar en el celular con la TV en el mismo Wi-Fi.

## Por verificar con la TV real
- Lista de canales: `getContentList` devolvió "Forbidden" sin clave. Probar con PSK o con la vinculación por PIN.
- Vinculación por PIN: probar el flujo completo (pedir PIN, escribirlo, comprobar `pairing.json`).
