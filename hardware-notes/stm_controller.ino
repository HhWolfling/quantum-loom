/*
 * ============================================================================
 * QUANTUM LOOM // HARDWARE 01 — STM Piezo Nervous System & PID Feedback Loop
 * ============================================================================
 * Target Hardware: Teensy 4.0 / 4.1 (or Arduino-compatible + 16-bit DAC/ADC)
 * Role: Maintains a sub-nanometer tunneling gap via constant-current PID
 *       control, sweeps X/Y raster grids, and triggers an emergency retract
 *       reflex if tunneling current spikes toward physical contact.
 *
 * License: MIT (2026 Hanna Urbańska (HhWolfling / Project Quantum Loom)
 * ============================================================================
 */

#include <Arduino.h>

// --- Hardware Pin Definitions (Analog / PWM placeholders for external 16-bit DAC/ADC) ---
const int PIN_ADC_TUNNEL   = A0;  // Reads amplified voltage from 100MΩ-1GΩ Transimpedance Amp
const int PIN_DAC_PIEZO_Z  = A1;  // Drives Z-axis piezo electrode (Height / Gap control)
const int PIN_DAC_PIEZO_X  = A2;  // Drives X-axis piezo quadrant (Fast scan axis)
const int PIN_DAC_PIEZO_Y  = A3;  // Drives Y-axis piezo quadrant (Slow frame axis)
const int PIN_LED_STATUS   = 13;  // Heartbeat / Tunneling lock indicator

// --- Analog Resolution (12-bit native Teensy/Due = 0..4095; upgrade to 65535 for external 16-bit) ---
const int DAC_MAX = 4095;
const int ADC_MAX = 4095;

// --- Tunneling & Safety Thresholds ---
// Example: 1 GΩ feedback resistor -> 1 nA tunneling current = 1.0 V at ADC
const float SETPOINT_VOLTS   = 0.50f;  // Target tunneling current (~0.5 nA)
const float CRASH_VOLTS      = 2.80f;  // Emergency threshold (~2.8 nA -> tip too close!)
const float VREF             = 3.30f;  // Logic reference voltage

// --- PID Controller Gains (Tune carefully on your physical rig!) ---
// Note: Because tunneling current grows EXPONENTIALLY as gap shrinks,
//       many STMs take log(I_tunnel) first to linearize the loop.
float Kp = 18.0f;   // Proportional gain (immediate reaction)
float Ki = 450.0f;  // Integral gain (eliminates steady-state height error)
float Kd = 0.05f;   // Derivative gain (damps mechanical ringing)

// --- Internal State Variables ---
float zPiezoPos      = DAC_MAX * 0.5f; // Start Z-piezo at mid-range (0 to 4095)
float integralError  = 0.0f;
float prevError      = 0.0f;
unsigned long lastMicros = 0;

// --- Raster Scan Parameters ---
const int GRID_SIZE  = 128;            // 128 x 128 atomic topography image
int scanX            = 0;
int scanY            = 0;
int scanDir          = 1;              // +1 forward, -1 retrace
bool isScanning      = false;          // Toggle via Serial command 'S'

// ============================================================================
// Helper: Read Tunneling Current (Converted to Pre-Amp Output Volts)
// ============================================================================
float readTunnelVolts() {
  // Oversample 4x to suppress high-frequency electronic jitter
  long sum = 0;
  for (int i = 0; i < 4; i++) {
    sum += analogRead(PIN_ADC_TUNNEL);
  }
  float avgRaw = sum / 4.0f;
  return (avgRaw / (float)ADC_MAX) * VREF;
}

// ============================================================================
// Helper: Write Clamped Value to Piezo DACs
// ============================================================================
void writePiezo(int pin, float value) {
  int clamped = constrain((int)round(value), 0, DAC_MAX);
  analogWrite(pin, clamped);
}

// ============================================================================
// Emergency Reflex: Instant Z-Retract on Tip Crash Risk
// ============================================================================
void emergencyRetract() {
  zPiezoPos = 0.0f; // Pull tip all the way back immediately
  integralError = 0.0f;
  writePiezo(PIN_DAC_PIEZO_Z, zPiezoPos);
  digitalWrite(PIN_LED_STATUS, HIGH);
  Serial.println("ALERT:CRASH_PROTECT_RETRACT");
  delay(250); // Pause briefly to let mechanical ringing settle
  digitalWrite(PIN_LED_STATUS, LOW);
}

// ============================================================================
// Setup
// ============================================================================
void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED_STATUS, OUTPUT);

  analogReadResolution(12);
  analogWriteResolution(12);

  // Park all piezo axes safely at neutral/retracted positions
  writePiezo(PIN_DAC_PIEZO_Z, zPiezoPos);
  writePiezo(PIN_DAC_PIEZO_X, DAC_MAX / 2);
  writePiezo(PIN_DAC_PIEZO_Y, DAC_MAX / 2);

  lastMicros = micros();
  Serial.println("QUANTUM_LOOM_STM_READY");
}

// ============================================================================
// Main Real-Time Feedback & Scanning Loop (~10 kHz target)
// ============================================================================
void loop() {
  unsigned long now = micros();
  float dt = (now - lastMicros) * 1e-6f;
  if (dt < 0.0001f) return; // Lock loop timing to ~10 kHz (100 µs step)
  lastMicros = now;

  // 1. Sense the Quantum Gap
  float vTunnel = readTunnelVolts();

  // 2. Crash-Protect Reflex (Highest Priority)
  if (vTunnel >= CRASH_VOLTS) {
    emergencyRetract();
    return;
  }

  // 3. Linearize Exponential Tunneling Signal via Natural Log
  //    Since I ~ exp(-2 * kappa * z), ln(I) is proportional to distance z!
  float safeCurrent  = max(vTunnel, 0.002f);
  float safeSetpoint = max(SETPOINT_VOLTS, 0.002f);
  float error = log(safeSetpoint) - log(safeCurrent);

  // 4. Compute PID Adjustment for Z-Piezo
  //    Positive error -> current too low -> extend tip closer (+Z)
  //    Negative error -> current too high -> retract tip away (-Z)
  integralError += error * dt;
  integralError = constrain(integralError, -10.0f, 10.0f); // Anti-windup clamp
  float derivative = (error - prevError) / dt;
  prevError = error;

  float deltaZ = (Kp * error) + (Ki * integralError) + (Kd * derivative);
  zPiezoPos = constrain(zPiezoPos + deltaZ, 0.0f, (float)DAC_MAX);

  // 5. Actuate the Piezo Muscle
  writePiezo(PIN_DAC_PIEZO_Z, zPiezoPos);

  // 6. Advance Raster Scan & Stream Height Map over USB Serial
  if (isScanning) {
    float normX = (float)scanX / (GRID_SIZE - 1);
    float normY = (float)scanY / (GRID_SIZE - 1);

    writePiezo(PIN_DAC_PIEZO_X, normX * DAC_MAX);
    writePiezo(PIN_DAC_PIEZO_Y, normY * DAC_MAX);

    // Stream telemetry packet: X, Y, Z_Height (topography), Tunnel_Volts
    Serial.print(scanX);
    Serial.print(',');
    Serial.print(scanY);
    Serial.print(',');
    Serial.print(zPiezoPos, 2);
    Serial.print(',');
    Serial.println(vTunnel, 4);

    // Step across raster line (serpentine scan)
    scanX += scanDir;
    if (scanX >= GRID_SIZE || scanX < 0) {
      scanDir = -scanDir;
      scanX += scanDir;
      scanY++;
      if (scanY >= GRID_SIZE) {
        scanY = 0; // Frame complete; loop scan
        Serial.println("FRAME_COMPLETE");
      }
    }
  }

  // 7. Listen for Host Commands ('S' = Start/Stop Scan, 'R' = Retract Tip)
  if (Serial.available() > 0) {
    char cmd = Serial.read();
    if (cmd == 'S' || cmd == 's') {
      isScanning = !isScanning;
      Serial.println(isScanning ? "SCAN_STARTED" : "SCAN_PAUSED");
    } else if (cmd == 'R' || cmd == 'r') {
      isScanning = false;
      emergencyRetract();
    }
  }
}
