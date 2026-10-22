# Carrito RoboChamp 2026 — control desde el celular

Programa para un ESP32 que mueve 4 motorreductores con 2 puentes H L298N
(uno para los motores de la izquierda y otro para los de la derecha) y se
controla con un joystick en el celular.

**La app es gratis y no hay que instalar nada:** el ESP32 crea su propia red
WiFi y le manda al celular una página con el control. Funciona en Android y
en iPhone, sin internet y sin cuentas.

<p align="center">
  <img src="docs/control-horizontal.png" alt="Pantalla del control: joystick, velocidad, giro y botón de PARO" width="600">
</p>

```
carrito_robochamp/
├── carrito_robochamp.ino   ← programa del ESP32 (motores, WiFi, paro de seguridad)
└── pagina.h                ← la "app": página con el joystick que se abre en el celular
```

---

## 1. Material

- ESP32 DevKit (ESP32-WROOM-32, de 30 o 38 pines)
- 2 módulos L298N
- 4 motorreductores con sus llantas
- Batería: el voltaje de los motores **+ unos 2 V** que se pierden en el L298N
  (por ejemplo 2 celdas Li-ion/LiPo de 7.4 V para motores de 6 V)
- Interruptor principal y fusible de acción rápida (los pide la inspección)
- Cables dupont

## 2. Conexiones

### Señales (ESP32 → L298N)

> **Importante:** quiten los jumpers **ENA** y **ENB** de los dos L298N; esos
> pines van al ESP32 para controlar la velocidad.

| L298N IZQUIERDO | ESP32 | | L298N DERECHO | ESP32 |
|---|---|---|---|---|
| ENA | GPIO 32 | | ENA | GPIO 23 |
| IN1 | GPIO 33 | | IN1 | GPIO 19 |
| IN2 | GPIO 25 | | IN2 | GPIO 18 |
| IN3 | GPIO 26 | | IN3 | GPIO 17 |
| IN4 | GPIO 27 | | IN4 | GPIO 16 |
| ENB | GPIO 13 | | ENB | GPIO 4 |
| GND | GND | | GND | GND |

### Motores

| L298N | Salida | Motor |
|---|---|---|
| Izquierdo | OUT1 / OUT2 | Izquierdo delantero |
| Izquierdo | OUT3 / OUT4 | Izquierdo trasero |
| Derecho | OUT1 / OUT2 | Derecho delantero |
| Derecho | OUT3 / OUT4 | Derecho trasero |

No importa el orden de los dos cables de cada motor: si uno gira al revés se
arregla en el programa (ver *Calibración*).

### Alimentación

```
Batería (+) ── FUSIBLE ── INTERRUPTOR ──┬── 12V  L298N izquierdo
                                        └── 12V  L298N derecho

Batería (−) ──┬── GND L298N izquierdo
              ├── GND L298N derecho
              └── GND ESP32            ← tierra común: sin esto no funciona

5V del L298N izquierdo ───── VIN del ESP32   (sólo de UN L298N, no de los dos)
```

- Dejen puesto el jumper de 5 V del L298N (el que está junto a la bornera)
  si la batería es de 12 V o menos.
- Si su placa dice **WROVER**, los GPIO 16 y 17 no se pueden usar: cámbienlos
  en el programa por 14 y 5.

## 3. Cargar el programa

1. Instalen el [Arduino IDE](https://www.arduino.cc/en/software) (gratis).
2. En **Herramientas → Placa → Gestor de placas**, busquen `esp32` e instalen
   **esp32 de Espressif Systems** (sirve la versión 2.x o 3.x). Si no aparece,
   en **Archivo → Preferencias → URLs adicionales de gestor de placas** peguen
   `https://espressif.github.io/arduino-esp32/package_esp32_index.json`.
3. Abran `carrito_robochamp/carrito_robochamp.ino`.
4. **Cambien el nombre y la contraseña de la red** al inicio del programa:
   ```cpp
   const char* NOMBRE_RED = "RoboChamp-MiEquipo";
   const char* CLAVE_RED  = "cambiar1234";   // mínimo 8 caracteres
   ```
5. Elijan **Herramientas → Placa → ESP32 Dev Module** y el puerto del ESP32.
6. Den clic en **Subir**. Si se queda en `Connecting....`, mantengan
   presionado el botón **BOOT** del ESP32 hasta que empiece a cargar.
7. Abran el **Monitor serie** a **115200** baudios: verán el nombre de la red
   y la dirección para abrir el control.

> No hace falta instalar ninguna librería.

## 4. Usar el control

1. Enciendan el carrito.
2. En el celular, conéctense a la red WiFi del carrito (`RoboChamp-MiEquipo`
   o el nombre que pusieron).
3. Si el celular avisa que la red no tiene internet, elijan **mantener la
   conexión**. Si no carga la página, **apaguen los datos móviles**.
4. Abran el navegador en **http://192.168.4.1**
5. Pongan el celular en horizontal. Arriba a la derecha debe decir
   **● Conectado** en verde.
6. Para que parezca app: menú del navegador → **Agregar a pantalla de inicio**.

| Control | Qué hace |
|---|---|
| Joystick | Arriba/abajo avanza y retrocede; izquierda/derecha gira. Mientras más lo muevan, más rápido. |
| Velocidad máxima | Limita la velocidad. Bájenla para maniobras finas en el laberinto. |
| Giro | Qué tan rápido gira. Bájenlo si el carrito gira demasiado brusco. |
| PARO | Detiene el carrito al instante. Para volver a moverlo, suelten y vuelvan a tocar el joystick. |

**El carrito se detiene solo cuando:** sueltan el joystick, presionan PARO,
cambian de app, les entra una llamada o se pierde la señal por más de medio
segundo.

## 5. Calibración

Todo se ajusta al inicio de `carrito_robochamp.ino`.

1. **Dirección de cada motor.** Levanten el carrito para que las llantas no
   toquen el piso y muevan el joystick hacia adelante. Si alguna llanta gira
   hacia atrás, cambien su `false` por `true`:
   ```cpp
   Motor izquierdos[] = {
     {   32,  33, 25, false },   // ... motor izquierdo delantero
     {   13,  26, 27, true  },   // ← este giraba al revés
   };
   ```
   Es normal que los dos motores de un mismo lado necesiten valores
   distintos, o que todo un lado esté invertido.
2. **`PWM_MINIMO`** (90): si al mover poquito el joystick los motores zumban
   pero no giran, súbanlo de 10 en 10.
3. **`PWM_MAXIMO`** (255): bájenlo si sus motores son de menor voltaje que la
   batería.
4. **`PASO_RAMPA`** (7): más bajo = arranque más suave; 100 = sin rampa.
5. **`FRENAR_AL_PARAR`** (`true`): al parar, los motores quedan frenados,
   lo que ayuda a que el carrito no se regrese en la rampa del sube y baja.
6. **`CANAL_WIFI`** (6): si en la competencia hay mucha interferencia,
   prueben 1 u 11.

## 6. Reglamento: lo que ya cumple el programa

| Inspección (sección 6) | Cómo lo cumple |
|---|---|
| *El robot se detiene cuando el conductor deja de accionar el control* | Al soltar el joystick se manda velocidad 0. Además el ESP32 detiene los motores si no recibe órdenes en 500 ms (`TIEMPO_SIN_SENAL_MS`), aunque el celular se apague o se desconecte. |
| *La conexión inalámbrica funciona* | La página muestra **● Conectado** y el retraso en ms. |
| *No interferir con otros equipos* (7.1) | Red con contraseña propia y sólo **un** celular conectado a la vez (`MAX_CELULARES`). |

Lo que tienen que poner ustedes: **interruptor principal** accesible y
marcado, **fusible**, batería bien sujeta y cables sin partes expuestas.

**Originalidad (5.3):** este programa es *código base*. Identifíquenlo como
tal en la inspección, entiendan cómo funciona (los jueces pueden pedir que lo
expliquen) y adáptenlo con la lógica de su misión.

## 7. Problemas comunes

| Problema | Solución |
|---|---|
| No aparece la red WiFi | Revisen el Monitor serie. La contraseña debe tener 8 caracteres o más. |
| La página no abre | Apaguen los datos móviles y escriban `http://192.168.4.1` (con `http://`). |
| El celular no se puede conectar a la red | Otro celular o computadora ya está conectado (sólo se permite uno). Desconéctenlo o reinicien el ESP32. |
| Dice "Sin conexión" | El carrito está apagado o muy lejos, o el celular se cambió solo a otra red WiFi. |
| El ESP32 se reinicia al arrancar los motores | Baja de voltaje: revisen la batería y la tierra común, bajen `PASO_RAMPA` y pongan un capacitor de 470–1000 µF entre VIN y GND del ESP32. |
| Un motor no se mueve nunca | Revisen que quitaron el jumper ENA/ENB y que el cable EN llega al pin correcto. |
| Los motores zumban pero no giran | Suban `PWM_MINIMO` o revisen que la batería esté cargada. |
| El carrito gira cuando debería ir derecho | Algún motor está invertido (ver *Calibración*). |

## 8. Pines libres para la Zona 1

La Zona 1 pide detectar el color de los paneles **automáticamente** y
mostrarlo con un indicador visual (LED RGB o pantalla). Quedaron libres:

- **GPIO 21 (SDA) y 22 (SCL)** para un sensor de color I2C (por ejemplo TCS34725)
- **GPIO 14, 2, 15 y 5** para un LED RGB o un servo
- **GPIO 34, 35, 36 y 39** sólo como entradas
