/*
  Carrito RoboChamp 2026 — control desde el celular por WiFi
  ----------------------------------------------------------
  Hardware:
    - ESP32 DevKit (ESP32-WROOM-32, de 30 o 38 pines)
    - L298N IZQUIERDO: motor izquierdo delantero (OUT1/OUT2) y trasero (OUT3/OUT4)
    - L298N DERECHO:   motor derecho delantero  (OUT1/OUT2) y trasero (OUT3/OUT4)

  Cómo funciona:
    1. El ESP32 crea su propia red WiFi (no necesita internet ni router).
    2. El celular se conecta a esa red y abre http://192.168.4.1
    3. La página (guardada en pagina.h) muestra un joystick y manda la
       velocidad de cada lado varias veces por segundo.
    4. Si sueltas el joystick o se pierde la señal, el carrito se detiene
       (lo pide la inspección técnica del reglamento, sección 6).

  No necesita librerías extra: sólo la placa "esp32" de Espressif
  (funciona con la versión 2.x y 3.x).

  Código base para el equipo: según la sección 5.3 del reglamento deben
  identificarlo como código base, entenderlo y adaptarlo.
*/

#include <WiFi.h>
#include <WebServer.h>
#include "pagina.h"

// ===================== CONFIGURACIÓN DEL EQUIPO =====================

// Nombre y contraseña de la red WiFi del carrito. ¡Cámbienlos!
// La contraseña debe tener al menos 8 caracteres.
const char* NOMBRE_RED = "RoboChamp-MiEquipo";
const char* CLAVE_RED  = "cambiar1234";
const int   CANAL_WIFI = 6;        // 1 a 13. Si hay interferencia en la pista, prueben otro.
const int   MAX_CELULARES = 1;     // Sólo el celular del conductor puede conectarse.

// Si el celular deja de mandar órdenes por este tiempo, el carrito se detiene.
const unsigned long TIEMPO_SIN_SENAL_MS = 500;

// PWM (velocidad) que reciben los motores: 0 a 255.
// PWM_MINIMO es lo mínimo para que el motorreductor alcance a girar;
// si con el joystick apenas movido no se mueve, súbanlo.
const int PWM_MINIMO = 90;
const int PWM_MAXIMO = 255;

// Rampa de arranque: cuánto (%) sube la velocidad cada 10 ms.
// 7 = de 0 a 100% en unos 0.15 s. Evita que patinen las llantas y que el
// ESP32 se reinicie por el pico de corriente. 100 = sin rampa.
// Frenar siempre es inmediato.
const int PASO_RAMPA = 7;

// true: al parar, el L298N frena el motor (se queda firme, útil en la rampa).
// false: al parar, el motor queda suelto y rueda libre.
const bool FRENAR_AL_PARAR = true;

// ===================== PINES =====================

struct Motor {
  uint8_t en;       // ENA o ENB (velocidad por PWM). ¡Quiten el jumper del L298N!
  uint8_t in1;      // IN1 o IN3
  uint8_t in2;      // IN2 o IN4
  bool invertido;   // Si este motor gira al revés, cambien a true.
};

// L298N IZQUIERDO
Motor izquierdos[] = {
  //  EN  INa INb  invertido
  {   32,  33, 25, false },   // ENA, IN1, IN2 -> OUT1/OUT2: motor izquierdo delantero
  {   13,  26, 27, false },   // ENB, IN3, IN4 -> OUT3/OUT4: motor izquierdo trasero
};

// L298N DERECHO
Motor derechos[] = {
  //  EN  INa INb  invertido
  {   23,  19, 18, false },   // ENA, IN1, IN2 -> OUT1/OUT2: motor derecho delantero
  {    4,  17, 16, false },   // ENB, IN3, IN4 -> OUT3/OUT4: motor derecho trasero
};

// Pines que quedan libres para la Zona 1 (sensor de color, LED RGB, servo):
//   21 (SDA) y 22 (SCL) para un sensor I2C como el TCS34725,
//   14, 2, 15 y 5 como salidas, y 34, 35, 36, 39 sólo como entradas.

// ===================== ESTADO =====================

WebServer servidor(80);

// Velocidad pedida por el celular y velocidad aplicada, en % (-100 a 100).
// Positivo = adelante, negativo = atrás.
volatile int objetivoIzq = 0, objetivoDer = 0;
volatile unsigned long ultimoComandoMs = 0;
int actualIzq = 0, actualDer = 0;
bool conSenal = false;

// ===================== MOTORES =====================

void configurarMotor(const Motor& m) {
  pinMode(m.in1, OUTPUT);
  pinMode(m.in2, OUTPUT);
  digitalWrite(m.in1, LOW);
  digitalWrite(m.in2, LOW);
  analogWrite(m.en, 0);
}

// velocidad en % de -100 (atrás) a 100 (adelante)
void moverMotor(const Motor& m, int velocidad) {
  if (m.invertido) velocidad = -velocidad;

  if (velocidad == 0) {
    // IN1 = IN2 = HIGH con EN encendido frena el motor; todo en LOW lo deja suelto.
    digitalWrite(m.in1, FRENAR_AL_PARAR ? HIGH : LOW);
    digitalWrite(m.in2, FRENAR_AL_PARAR ? HIGH : LOW);
    analogWrite(m.en, FRENAR_AL_PARAR ? 255 : 0);
    return;
  }

  digitalWrite(m.in1, velocidad > 0 ? HIGH : LOW);
  digitalWrite(m.in2, velocidad > 0 ? LOW : HIGH);
  analogWrite(m.en, map(abs(velocidad), 1, 100, PWM_MINIMO, PWM_MAXIMO));
}

void moverLado(Motor* lado, int velocidad) {
  moverMotor(lado[0], velocidad);
  moverMotor(lado[1], velocidad);
}

// Acerca la velocidad actual a la pedida sin dar tirones al arrancar.
int aplicarRampa(int actual, int objetivo) {
  bool cambioDeSentido = (actual > 0 && objetivo < 0) || (actual < 0 && objetivo > 0);
  if (cambioDeSentido) actual = 0;                    // primero se detiene
  if (abs(objetivo) <= abs(actual)) return objetivo;  // bajar velocidad es inmediato
  if (objetivo > actual) return (actual + PASO_RAMPA < objetivo) ? actual + PASO_RAMPA : objetivo;
  return (actual - PASO_RAMPA > objetivo) ? actual - PASO_RAMPA : objetivo;
}

// Tarea aparte que actualiza los motores cada 10 ms. Así el paro por falta
// de señal funciona aunque el WiFi se trabe atendiendo al celular.
void tareaMotores(void*) {
  for (;;) {
    bool haySenal = ultimoComandoMs != 0 && millis() - ultimoComandoMs < TIEMPO_SIN_SENAL_MS;
    if (!conSenal && haySenal) Serial.println("Control del celular activo");
    if (conSenal && !haySenal) Serial.println("Sin señal del celular: motores detenidos");
    conSenal = haySenal;

    int nuevaIzq = aplicarRampa(actualIzq, haySenal ? objetivoIzq : 0);
    int nuevaDer = aplicarRampa(actualDer, haySenal ? objetivoDer : 0);
    if (nuevaIzq != actualIzq) moverLado(izquierdos, nuevaIzq);
    if (nuevaDer != actualDer) moverLado(derechos, nuevaDer);
    actualIzq = nuevaIzq;
    actualDer = nuevaDer;

    vTaskDelay(pdMS_TO_TICKS(10));
  }
}

// ===================== SERVIDOR WEB =====================

void enviarPagina() {
  servidor.send_P(200, "text/html", PAGINA);
}

// /m?i=<izquierda>&d=<derecha>   valores de -100 a 100
void recibirMovimiento() {
  if (!servidor.hasArg("i") || !servidor.hasArg("d")) {
    servidor.send(400, "text/plain", "faltan i y d");
    return;
  }
  objetivoIzq = constrain(servidor.arg("i").toInt(), -100, 100);
  objetivoDer = constrain(servidor.arg("d").toInt(), -100, 100);
  ultimoComandoMs = millis();
  servidor.sendHeader("Cache-Control", "no-store");
  servidor.send(200, "text/plain", "ok");
}

void alConectarse(WiFiEvent_t evento) {
  if (evento == ARDUINO_EVENT_WIFI_AP_STACONNECTED) Serial.println("Celular conectado a la red");
  if (evento == ARDUINO_EVENT_WIFI_AP_STADISCONNECTED) Serial.println("Celular desconectado");
}

// ===================== PROGRAMA PRINCIPAL =====================

void setup() {
  // Primero los motores, para que el carrito arranque detenido.
  for (Motor& m : izquierdos) configurarMotor(m);
  for (Motor& m : derechos) configurarMotor(m);
  moverLado(izquierdos, 0);
  moverLado(derechos, 0);

  Serial.begin(115200);
  delay(200);

  WiFi.onEvent(alConectarse);
  WiFi.mode(WIFI_AP);
  if (!WiFi.softAP(NOMBRE_RED, CLAVE_RED, CANAL_WIFI, 0, MAX_CELULARES)) {
    Serial.println("No se pudo crear la red. ¿La contraseña tiene al menos 8 caracteres?");
  }
  WiFi.setSleep(false);  // menos retraso en el control

  servidor.on("/", enviarPagina);
  servidor.on("/m", recibirMovimiento);
  servidor.onNotFound([]() { servidor.send(404, "text/plain", "no existe"); });
  servidor.begin();

  xTaskCreatePinnedToCore(tareaMotores, "motores", 4096, nullptr, 2, nullptr, 1);

  Serial.println();
  Serial.println("=== Carrito RoboChamp listo ===");
  Serial.print("Red WiFi: ");
  Serial.println(NOMBRE_RED);
  Serial.print("Abre en el celular: http://");
  Serial.println(WiFi.softAPIP());
}

void loop() {
  servidor.handleClient();
  delay(1);
}
