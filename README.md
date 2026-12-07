# GM CAR PARKING SIMULATOR

An ultra-premium 3D car parking and open-world driving simulator inspired by classic Car Parking Multiplayer mechanics, featuring an original black-and-gold luxury interface, 32 Chevrolet/GM vehicles, realistic physics, Web Audio synthesis, and an Uzbekistan-inspired open world.

---

## Quick Start & Setup Instructions

### Option 1 — Instant Launch (Works Offline)
All 3D models, textures, and audio are generated procedurally and **Three.js r147.0 (MIT)** is bundled locally in `assets/vendor/three.min.js`.
Simply double-click **`index.html`** in your file explorer to open and play in any modern WebGL2/WebGL browser (Chrome, Edge, Firefox, Safari).

### Option 2 — Local HTTP Server (Recommended for Multi-Tab Multiplayer)
Run any static file server in the project root:
- **VS Code Live Server:** Right-click `index.html` → *Open with Live Server*
- **Node.js:** `npx serve .`
- **Python:** `python -m http.server 8080`

Then open `http://localhost:8080` (or the printed port). To test live multiplayer between tabs, open a second tab to the same URL and join the same Room Code in **Multiplayer Lobby**.

---

## Project Architecture

```text
├── index.html                 # HTML5 screens, garage UI, HUD, touch & steering wheel controls
├── style.css                  # Luxury Black & Gold CSS3 design system, glassmorphism, responsive layout
├── script.js                  # Core GMCarSimulator loop, 5 cameras, 6 game modes, minimap & cluster
├── assets/
│   └── vendor/
│       └── three.min.js       # Three.js r147.0 (MIT License)
└── js/
    ├── catalog.js             # 32 GM/Chevrolet vehicle specs, paints & 10 parking missions
    ├── textures.js            # Procedural UZ license plates, gauges, asphalt, Chorsu & mahalla textures
    ├── carBuilder.js          # 3D car models: doors, cockpit, suspension, 5 rims, spoilers, lights
    ├── worldBuilder.js        # Tashkent, Chorsu Dome, TV Tower, Andijan Mahalla, Canal Bridge, zones
    ├── physics.js             # 60Hz vehicle dynamics, Auto PRND / 6-Speed Manual, drift, fuel & damage
    ├── audio.js               # Web Audio API synth: engine RPM, shifts, tire screech, horn, ambient
    ├── traffic.js             # AI traffic vehicles & City Racing rivals
    ├── multiplayer.js         # BroadcastChannel multi-tab sync, WebSocket hook & simulated room peers
    └── garage.js              # 3D rotating showroom turntable, buy/sell economy & localStorage persistence
```

---

## Controls

| Action | Keyboard | Touch / On-Screen |
|---|---|---|
| Accelerate / Brake & Reverse | `W` / `S` or `↑` / `↓` | `GAS` / `BRAKE REV` pedals |
| Steer Left / Right | `A` / `D` or `←` / `→` | Touch arrows OR draggable Steering Wheel |
| Handbrake (Drift) | `Space` | `P BRAKE` button |
| Shift Up / Down | `E` / `Q` or `Left Shift` / `Left Ctrl` | `▲` / `▼` beside Gear Indicator |
| Switch Camera (5 Views) | `C` | `📷 Camera` HUD button |
| Headlights / Hazards | `L` / `B` | `💡 Lights` / `⚠ Hazard` buttons |
| Open / Close Doors | `O` | `🚪 Doors` button |
| Car Horn | `H` | Hold `📢 Horn` button |
| Auto / Manual Toggle | `M` | `⚙ AUTO/MANUAL` button |
| Zone Action (Fuel/Tune/Shop) | `F` | On-screen prompt button |
| Reset Car / Pause | `R` / `Esc` | `↺ Reset` / `☰` buttons |

*Tip:* Open **Settings → Steering Control Style** on desktop to test the on-screen **Steering Wheel** or **Touch Pedals** anytime.

---

## Included GM Collection (32 Vehicles)

Chevrolet Cobalt, Lacetti, Nexia 1, Nexia 2, Nexia 3, Gentra, Malibu, Malibu 2, Malibu XL, Onix, Tracker, Equinox, Captiva, Traverse, Tahoe, Camaro, Corvette, Impala, Cruze, Spark, Matiz, Damas, Labo, Orlando, Blazer, Suburban, Silverado, Colorado, Aveo, Volt, Trailblazer, and Monza RS.

---

## Assets & Licensing
- **Three.js (`assets/vendor/three.min.js`)**: MIT License — Copyright © 2010–2022 Three.js Authors.
- **3D Vehicles, World Geometry, Textures & Audio**: 100% procedurally generated in client-side JavaScript/Canvas2D/WebAudio with no proprietary third-party binary assets required.
