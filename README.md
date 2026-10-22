# KikinJuega: La Aventura

Juego de plataformas para móvil inspirado en el canal de YouTube
[@KikinJuega_YT](https://www.youtube.com/@KikinJuega_YT) y su primer video
"¡Sobreviví al MOD VERITY en Minecraft!".

## Cómo jugar

- **En el navegador (HTML):** abre `dist/kikinjuega.html` en el móvil (en horizontal) o en el PC.
  Es un solo archivo y funciona sin internet.
- **En Android (APK):** copia `dist/KikinJuega.apk` al móvil e instálalo
  (Android te pedirá permitir "instalar apps de origen desconocido").

### Controles

| Acción | Táctil | Teclado | Mando |
|---|---|---|---|
| Moverse | ◀ ▶ | ← → / A D | Stick / cruceta |
| Saltar (mantén para más alto) | ▲ | Espacio / W / ↑ | A |
| Dash | DASH | Shift / X | B |
| Golpe al suelo / bajar de plataformas | ▼ | S / ↓ | Abajo |
| Láser (con el poder Ojos Láser) | LÁSER | J / C | X |
| Pausa | II | Esc / P | Start |

## Qué trae

- **9 niveles en 3 mundos:** Pradera Pixel, Cuevas Oscuras (con oscuridad y antorchas) y
  la Mansión de Verity. El último nivel es el jefe final, **Verity Gigante**.
- **Poderes que se desbloquean:** doble salto, dash, salto en pared y golpe al suelo.
- **Objetos:** Ojos Láser (del hámster del canal), imán de subs, escudo y turbo.
- **Enemigos:** zombis, explotones, murciélagos, arañas, esqueletos que disparan flechas,
  gelatinas y Verity, que te persigue atravesando paredes.
- **Modo Infinito:** el mundo se genera solo mientras huyes de Verity. Hay récord de distancia.
- **Tienda con 9 skins:** Kikin Hámster (el de la foto del canal), Zombi, Ninja, Fantasma,
  Dorado, Diamante, Verity, Arcoíris... Se compran con los subs que recoges.
- **21 logros**, recompensa diaria, 3 diamantes escondidos por nivel y récords de tiempo.
- Bloques `?` y `!`, plataformas móviles, bloques que caen, slime que rebota, llaves y puertas,
  pinchos, lava y puntos de control.
- Música y efectos chiptune generados en el propio juego, vibración y la partida se guarda sola.

## Estructura

```
game/src/index.html      Página, estilos y menús
game/src/js/*.js         Código del juego (se une en orden alfabético)
tools/build_web.py       Une todo en dist/kikinjuega.html
android/                 App Android (WebView) que carga el juego
android/build-apk.sh     Compila y firma dist/KikinJuega.apk
dist/                    Juego listo: HTML, APK e icono
```

## Compilar

```bash
python3 tools/build_web.py     # genera dist/kikinjuega.html
android/build-apk.sh 2 1.1     # genera dist/KikinJuega.apk (versionCode, versionName)
```

`build-apk.sh` no necesita Android Studio: solo Java 11+, Python 3, `curl`, `unzip` y `zip`.
La primera vez descarga sus herramientas (aapt2, dx, apksigner y android.jar) en `android/.tools/`.

Para actualizar la app en un móvil donde ya está instalada, sube el `versionCode`
(primer argumento). El APK se firma con `android/kikinjuega.keystore` (contraseña `kikinjuega`),
que está en el repo para que todas las versiones se puedan instalar encima de la anterior.
Si algún día lo publicas en Google Play, crea una clave nueva y privada.
