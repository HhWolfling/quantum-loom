# Hardware Notes // 01 — DIY Piezoelectric Scanner & Tunneling Sensor

**Goal:** Build a room-temperature, open-air **Scanning Tunneling Microscope (STM)** stage capable of sub-nanometer positioning and picoampere-to-nanoampere tunneling current detection on a desktop budget (~\$80–\$150).

---

## 1. System Architecture (How the Hardware Connects)

```text
[ PC / Browser UI ] 
       │  (USB Serial)
       ▼
[ Microcontroller (Teensy 4.0 / ESP32) + 16-bit DAC ]
       │  (Analog X, Y, Z Control Voltages)
       ▼
[ High-Voltage Piezo Driver (Op-Amp Stage) ] ──► [ Quadrant Piezo Buzzer Disc ]
                                                        │ (Sub-nm flex)
                                                        ▼
[ HOPG Graphite Sample ] ◄─── (~0.5 nm gap) ───► [ Cut Pt-Ir / Tungsten Tip ]
       │
       │ (Bias Voltage: ~50 mV – 500 mV)
       │ (Tunneling Current: ~0.5 nA – 5 nA)
       ▼
[ Transimpedance Amplifier (100 MΩ – 1 GΩ feedback) ]
       │  (Converts nanoamps -> readable Volts)
       ▼
[ 16-bit ADC ] ──► [ Microcontroller Feedback Loop ]
```

---

## 2. Bill of Materials (BOM)

### A. Mechanical & Piezoelectric Actuator (The "Hand")

| Component | Specification | Est. Cost | Role in the Loom |
| :--- | :--- | :--- | :--- |
| **Piezo Buzzer Disc** | 27mm or 35mm brass/ceramic piezo disc (unhoused) | $2–$5 | Scored into 4 quadrants (N, S, E, W) to act as an X/Y/Z sub-nanometer scanner (~1–5 nm/Volt). |
| **Fine Approach Screws** | 3x M3 or 1/4"-80 fine-pitch brass screws + steel balls | $10–$20 | Kinematic tripod mount to manually bring the tip within ~1 micrometer before the piezo takes over. |
| **Vibration Isolation** | Heavy steel/granite slab + sorbothane feet or bungee suspension | $15–$25 | Blocks footsteps and desk hum (which are millions of times larger than an atom). |
| **Conductive Epoxy / Solder** | Silver conductive epoxy or low-temp solder | $10 | Attaches ultra-thin magnet wire (36–40 AWG) to the piezo quadrants without weighing them down. |

### B. Tunneling Tip & Sample (The "Probe & Canvas")

| Component | Specification | Est. Cost | Role in the Loom |
| :--- | :--- | :--- | :--- |
| **Tip Wire** | 0.25mm Platinum-Iridium (80/20 Pt-Ir) or Tungsten wire | $15–$25 | Cut at a sharp 45° angle with flush cutters while pulling—leaving a single-atom micro-tip at the edge. |
| **HOPG Sample** | Highly Oriented Pyrolytic Graphite (ZYB or ZYH grade, 10x10mm) | $25–$40 | Cleaved with Scotch tape to expose atomically flat, oxidation-free carbon honeycombs in open air. |

### C. Low-Noise Electronics (The "Nervous System")

| Component | Specification | Est. Cost | Role in the Loom |
| :--- | :--- | :--- | :--- |
| **Transimpedance Op-Amp** | **LMP7721** or **OPA129** (Ultra-low input bias current, femtoamp range) | $8–$15 | Amplifies tiny 1 nA tunneling currents into a clean 0.1V–1V signal without leaking current itself. |
| **Feedback Resistor** | 100 MΩ to 1 GΩ metal-film/glass resistor (high precision) | $5–$10 | Sets the gain: $V_{out} = -I_{tunnel} \times R_f$ (1 nA × 100 MΩ = 100 mV). |
| **16-bit DAC & ADC** | **AD5761** / **DAC8568** (DAC) + **ADS1115** (ADC) | $10–$20 | Gives smooth voltage steps so the tip doesn't "stair-step" or crash into the graphite atoms. |
| **Microcontroller** | **Teensy 4.0/4.1** or **STM32** | $20–$30 | Runs the fast PID constant-current feedback loop and streams height data over USB. |
| **Metal Enclosure** | Die-cast aluminum Hammond box | $10–$15 | Acts as a **Faraday cage** to shield the 1 GΩ amplifier from 50Hz/60Hz room wiring hum. |

---

## 3. Three Golden Rules for First-Time Builders
1. **Cleanliness Around the 1 GΩ Resistor:** Fingerprint oils on the PCB or op-amp pins conduct more current than the quantum tunneling gap. Clean the amplifier board with 99% isopropyl alcohol and handle with gloves.
2. **The "Pull-and-Snip" Tip Technique:** Don't just crush the Pt-Ir wire with cutters—pull gently outward while snipping at a shallow angle so the metal tears into a microscopic whisker.
3. **Start With Coarse Approach Protection:** Program the microcontroller to immediately retract the Z-piezo the millisecond tunneling current exceeds a safe threshold (e.g., 5 nA) so you don't blunt your atom-sharp tip on the graphite.

---

## 4. Reference Open-Source Builds
* **Dan Berard’s DIY STM:** Classic open-hardware schematic using a quadrant piezo buzzer and LMP7721 pre-amp.
* **OpenSTM / PandaSTM:** Modern community-maintained designs with 3D-printable kinematic stages.
