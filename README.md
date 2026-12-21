# Quantum Loom 𖦹🎀✨

> *Weaving wavefunctions, surface-state standing waves, plasmonic picocavities, and open-air tunneling hardware.*

**Quantum Loom** is a collection of zero-dependency interactive physics instruments, high-resolution Python wave solvers, and DIY Scanning Tunneling Microscope (STM) hardware notes. It traces a single thread from textbook 1D quantum tunneling to 2D electronic interferometry on noble-metal surfaces and sub-nanometer optical confinement under an atomic gold tip.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="quantum-loom-02-circle.gif" alt="Quantum Loom // 02 — Animated Phase Re(ψ) Standing Waves in a 36-Atom Circular Corral" width="100%" />
      <br />
      <sub><strong>02 — Live Phase Loop (5s GIF)</strong> · Animated Re(&psi;) standing waves in 36-atom Cu(111) corral</sub>
    </td>
    <td align="center" width="50%">
      <img src="quantum-loom-02-circle.png" alt="Quantum Loom // 02 — HiDPI Phase Re(ψ) Snapshot of 36-Atom Circular Corral" width="100%" />
      <br />
      <sub><strong>02 — Live Phase Frame (PNG)</strong> · Interactive browser capture with STM iso-contours &amp; 5 nm scale</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="corral_circle.png" alt="Quantum Loom // 02A — 48-Atom Circular Quantum Corral on Cu(111)" width="100%" />
      <br />
      <sub><strong>02A — Circular Quantum Corral (300 DPI)</strong> · 48 Fe atoms on Cu(111) LDOS</sub>
    </td>
    <td align="center" width="50%">
      <img src="corral_mirage.png" alt="Quantum Loom // 02B — Elliptical Quantum Mirage on Cu(111)" width="100%" />
      <br />
      <sub><strong>02B — Elliptical Quantum Mirage (300 DPI)</strong> · Real atom at F1 projected onto empty F2</sub>
    </td>
  </tr>
</table>

---

## Interactive Browser Instruments

Each visual module is a zero-dependency HTML5 Canvas instrument linked via a top-left suite switcher (`01 Tunnel · 02 Corral · 03 Cavity`)—no bundler, build step, or external runtime required. Open any file directly in a modern browser or serve the folder over HTTP / GitHub Pages.

| Module | File | Physics & Model | Key Interactions |
| :--- | :--- | :--- | :--- |
| **01 — Wave Tunneling & Phase Oscillator** | [`index.html`](index.html) | 1D Time-Dependent Schrödinger Equation ($i\partial_t \psi = -\tfrac{1}{2}\nabla^2\psi + V\psi$) via Visscher staggered leapfrog with Complex Absorbing Boundaries | Switch between Single Barrier, Double Well, and Step; drag the barrier height/position directly, click anywhere to fire packets, inspect live $R/T$ flux & slow-mo (`S`) |
| **02 — Quantum Corral & Mirage** | [`corral.html`](corral.html) | 2D Cu(111) Shockley surface state solved via self-consistent multiple $s$-wave cylindrical scattering (adaptive-res complex linear solver) | Drag, drop, or lift pinned atoms; toggle LDOS ($\lvert\psi\rvert^2$), animated Phase $\operatorname{Re}(\psi)$ (`V`), and STM iso-contours (`C`); sweep a live $dI/dV$ line-scan across Mirage, Circle, Pentagram, and Coupled Rings |
| **03 — Plasmonic Tip & Picocavity** | [`plasmon_tip.html`](plasmon_tip.html) | Adiabatic plasmon nanofocusing, gap-mode polaritons, single-molecule TERS Raman sidebands & STML on Au(111) | 2D STM drag (piezo gap $d$ & lateral scan), click the live optical/Raman spectrum to tune $\hbar\omega$, trigger femtosecond pulse shockwaves (`Space`), toggle single-molecule TERS (`M`) & opt-in harmonic audio |

### Exporting Art & Clips (`capture.js`)

All three modules share [`capture.js`](capture.js), a zero-dependency client-side exporter built for archiving frames and motion studies:
- **Capture PNG** — downloads a full-HiDPI, HUD-free snapshot of the current canvas.
- **5s GIF (`G`)** — records a 5-second, 15 fps looping **GIF89a** clip quantized to a custom 256-color *Quantum Loom* mineral palette (works offline over `file://` as well as hosted over HTTP).

### Quick Launch

```bash
# Option 1: Open directly in your browser
# Double-click index.html, corral.html, or plasmon_tip.html

# Option 2: Run a local static server from the repository root
python -m http.server 8000
```

Then visit `http://localhost:8000/` (Module 01), `/corral.html` (Module 02), or `/plasmon_tip.html` (Module 03).

---

## High-Resolution Python Solver (`2d_corral.py`)

[`2d_corral.py`](2d_corral.py) implements the full 2D multiple-scattering solver in NumPy and renders 300 DPI Local Density of States ($|\psi(\mathbf{r})|^2$) figures using the custom *Quantum Loom* obsidian-to-gold colormap.

It reproduces two landmark IBM STM geometries:
- **Circular Corral (1993):** 48 atoms arranged on a $7.1\text{ nm}$ ring on $\text{Cu}(111)$ → [`corral_circle.png`](corral_circle.png)
- **Quantum Mirage (2000):** 36-atom ellipse ($a = 8.2\text{ nm}$, $e = 0.55$) with a single real scatterer at focus $F_1$ refocusing its electronic signature onto the empty focus $F_2$ → [`corral_mirage.png`](corral_mirage.png)

### Usage

```bash
pip install numpy matplotlib
python 2d_corral.py
```

---

## Open-Air Hardware Notes (`piezo_bom.md`)

Because the phenomena simulated here live beneath a scanning tunneling tip, [`piezo_bom.md`](piezo_bom.md) documents a desktop-budget (~\$80–\$150) bill of materials and architecture for a room-temperature, open-air STM stage:

- **Actuator:** 4-quadrant scored piezo buzzer disc + kinematic fine-approach tripod + vibration isolation
- **Probe & Canvas:** Pull-and-snip Pt-Ir / tungsten micro-tip over Scotch-tape-cleaved HOPG graphite
- **Electronics:** Femtoamp-input transimpedance pre-amp (LMP7721 / OPA129, $100\text{ M}\Omega$–$1\text{ G}\Omega$ feedback), 16-bit DAC/ADC, Teensy/STM32 constant-current PID feedback loop, and aluminum Faraday enclosure

See [`piezo_bom.md`](piezo_bom.md) for the full schematic flow, component table, build tips, and open-hardware references.

---

## Repository Structure

```text
quantum-loom/
├── index.html                   # Quantum Loom // 01 — 1D Schrödinger wave tunneling
├── corral.html                  # Quantum Loom // 02 — Interactive 2D quantum corral & mirage
├── plasmon_tip.html             # Quantum Loom // 03 — Plasmonic STM tip & picocavity
├── capture.js                   # Shared zero-dependency PNG & 5s looping GIF89a exporter
├── 2d_corral.py                 # NumPy/Matplotlib 300 DPI multiple-scattering corral renderer
├── corral_circle.png            # Rendered 48-atom circular corral (02A, 300 DPI)
├── corral_mirage.png            # Rendered elliptical quantum mirage (02B, 300 DPI)
├── quantum-loom-02-circle.gif   # Live 5s animated Phase Re(ψ) capture (Module 02)
├── quantum-loom-02-circle.png   # Live HiDPI Phase Re(ψ) snapshot (Module 02)
├── piezo_bom.md                 # Hardware Notes // 01 — DIY STM scanner & amplifier BOM
├── LICENSE.txt                  # Dual license (MIT + CC BY 4.0)
└── README.md                    # Project overview
```

> **Open Trajectory:** Quantum Loom is an ongoing, open-ended workbench at the threshold between physics simulation and generative instrument design—further modules (`04+`) are actively incubating.

---

## Visual Grammar

All instruments and renders share a dark mineral palette tuned for wave-phase legibility and high-contrast resonance peaks:

| Role | Hex | Usage |
| :--- | :--- | :--- |
| **Obsidian Void** | `#050508` / `#06070a` | Primary stage & trough background |
| **Amethyst Node** | `#38295c` / `#7b2cbf` | Destructive nodes & coherent plasmon strands |
| **Antique Gold** | `#e6c25b` | Atomic lattices, HUD telemetry & resonance crests |
| **Electric Cyan** | `#4deeea` / `#7de2d1` | Surface plasmons, tunneling filaments & elliptical foci |
| **Blood-Orange** | `#e85d2a` | Sub-nm picocavity optical hotspot & STML emission |

---

## License

Quantum Loom is dual-licensed — see [`LICENSE.txt`](LICENSE.txt) for full terms:

- **Software, interactive web modules & Python solvers:** [MIT License](LICENSE.txt) — Copyright © 2026 Hanna Urbańska (`HhWolfling`)
- **Visual renders (`*.png`) & hardware notes (`piezo_bom.md`):** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (attribution to Hanna Urbańska / `HhWolfling` — *Quantum Loom*)
