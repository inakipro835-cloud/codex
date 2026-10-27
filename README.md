# KikinJuega: La Aventura

Juego de plataformas 2.5D para móvil inspirado en el canal de YouTube
[@KikinJuega_YT](https://www.youtube.com/@KikinJuega_YT) y su primer video
"¡Sobreviví al MOD VERITY en Minecraft!", con cosas al estilo Brawl Stars.
El protagonista es **Kikin, un elefante** de bloques con orejas grandes, trompa y colmillos.

## Cómo jugar

- **En el navegador (HTML):** abre `dist/kikinjuega.html` en el móvil (en horizontal) o en el PC.
  Es un solo archivo y funciona sin internet.
- **En Android (APK):** copia `dist/KikinJuega.apk` al móvil e instálalo
  (Android te pedirá permitir "instalar apps de origen desconocido"). La versión 2.3 se instala
  encima de las anteriores sin perder la partida.

### Controles

| Acción | Táctil | Teclado | Mando |
|---|---|---|---|
| Moverse | ◀ ▶ | ← → / A D | Stick / cruceta |
| Saltar (mantén para más alto) | ▲ | Espacio / W / ↑ | A |
| Atacar (3 disparos que se recargan) | ATACAR | J / C / F | X |
| SÚPER (cuando la barra está llena) | SÚPER | Q / E / V | Y / LB |
| Dash | DASH | Shift / X | B |
| Golpe al suelo / bajar de plataformas | ▼ | S / ↓ | Abajo |
| Pin (emoticono) | 🙂 | G / T | Select |
| Pausa | II | Esc / P | Start |

## Qué trae

- **Gráficos 2.5D:** el mundo está hecho de bloques 3D con profundidad, sombras, luces de antorcha
  y fondos con paisaje. Los personajes son modelos 3D de bloques (estilo Minecraft) animados;
  Kikin el elefante mueve la trompa y aletea las orejas al correr y saltar, se aplasta al
  caer y levanta la trompa con un **trompetazo** al usar el Súper o al ganar.
  En *Ajustes → Calidad 2.5D* está en «Auto»: si el móvil va lento, baja la resolución sola.
  En *Ajustes → Gráficos* se puede cambiar a "Clásico 2D" si el móvil va lento.
- **18 niveles en 6 mundos**, cada uno con algo distinto:
  1. Pradera Pixel (con un nivel con lluvia)
  2. Cuevas Oscuras (oscuridad, lava, llaves y puertas)
  3. Mansión de Verity (Verity te persigue; jefe: **Verity Gigante**)
  4. Desierto Ardiente (cactus, arenas movedizas, ráfagas de viento y una tormenta que te persigue)
  5. Picos Helados (hielo que resbala, carámbanos que caen, noche polar; jefe: **Yeti Gigante**)
  6. Arena Brawl (Atrapagemas, Supervivencia con gas venenoso; jefe final: **Mega Robot**)
- **Cosas al estilo Brawl Stars:** ataques distintos según la skin (bláster, escopeta, rayo,
  bombas, puñetazos, dagas) con 3 cargas de munición, barra de **SÚPER**, gemas, **cubos de poder**
  que dan más vida y daño, arbustos para esconderse, plataformas de salto, gas venenoso,
  **Kikin Drops** (cajas que suben de rareza al tocarlas: rara, súper rara, épica, mítica y
  legendaria) y el **Camino de Trofeos** con recompensas.
- **17 tipos de enemigos:** zombis, explotones, murciélagos, arañas, esqueletos, gelatinas,
  fantasmas, momias, escorpiones, buitres, muñecos de nieve, pingüinos, yetis, robots, torretas,
  drones y Verity. Los más duros tienen barra de vida.
- **Habilidades que se desbloquean:** doble salto, dash, salto en pared y golpe al suelo.
- **Modo Infinito:** el mundo se genera solo y pasa por los 6 temas mientras huyes de Verity.
- **16 skins de elefante** (9 normales con Kikin Minero, 6 de la Arena y Kikin Verity): zombi, ninja,
  fantasma, de oro, de diamante, rosa arcoíris, vaquero, luchador, cactus, robot... **39 logros**,
  recompensa diaria, 3 diamantes escondidos por nivel y récords de tiempo.
- **Referencias y homenajes:**
  - *Minecraft:* bloques de **TNT** que explotan en cadena (rómpelos con un disparo o desde abajo),
    **cofres** con premios, la skin **Kikin Minero** con pico, textos amarillos en el título
    ("¡Verity te está mirando!") y la pantalla "¡HAS MUERTO!".
  - *Mod Verity:* el **Diario** con 9 notas escondidas que cuentan qué pasó al instalar el mod
    (y una nota final al terminar el juego). Verity se asoma por las esquinas y por detrás del
    suelo en todos los mundos, no solo en la mansión.
  - *Brawl Stars:* **pines** (emoticonos) que puedes lanzar mientras juegas, la pantalla
    "¡VICTORIA!", el premio **Jugador Estelar** (+5 trofeos si no te dan o coges todos los
    diamantes) y carteles que hablan de Atrapagemas, Supervivencia y las peleas de jefe.
  - En *Ajustes* hay una sección de **Referencias** con los créditos de cada juego.
- **Menú con Kikin:** el elefante aparece en el título con la skin que llevas puesta. Tócalo
  y suelta un trompetazo.
- **Pensado para el móvil:** los botones táctiles no tapan al personaje, la trompa aspira los
  subs que pasan cerca, y la pantalla de victoria cabe entera en horizontal.
- Música y efectos chiptune generados en el propio juego, vibración, y la partida se guarda sola.

## Estructura

```
game/src/index.html      Página, estilos y menús
game/src/js/*.js         Código del juego (se une en orden alfabético)
  07-render3d.js         Vista 2.5D (three.js)
  05b-draw.js            Vista clásica 2D y HUD
game/src/vendor/         three.js r158 (licencia MIT, ver THREE-LICENSE.txt)
tools/build_web.py       Une todo en dist/kikinjuega.html
android/                 App Android (WebView) que carga el juego
android/build-apk.sh     Compila y firma dist/KikinJuega.apk
dist/                    Juego listo: HTML, APK e icono
```

## Compilar

```bash
python3 tools/build_web.py     # genera dist/kikinjuega.html
android/build-apk.sh 5 2.3     # genera dist/KikinJuega.apk (versionCode, versionName)
```

`build-apk.sh` no necesita Android Studio: solo Java 11+, Python 3, `curl`, `unzip` y `zip`.
La primera vez descarga sus herramientas (aapt2, dx, apksigner y android.jar) en `android/.tools/`.

Para actualizar la app en un móvil donde ya está instalada, sube el `versionCode`
(primer argumento). El APK se firma con `android/kikinjuega.keystore` (contraseña `kikinjuega`),
que está en el repo para que todas las versiones se puedan instalar encima de la anterior.
Si algún día lo publicas en Google Play, crea una clave nueva y privada.

Es un juego fan: los personajes y mecánicas "estilo Brawl" son originales, inspirados en el juego,
no copias de los de Supercell.
