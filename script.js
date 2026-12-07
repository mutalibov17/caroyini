/**
 * GM CAR PARKING SIMULATOR — Main Game Engine & UI Controller
 */
(() => {
  'use strict';

  const { Catalog, CarBuilder, WorldBuilder, VehiclePhysics, SoundEngine, TrafficManager, MultiplayerManager, GarageManager } = window.GMSim;

  class GMCarSimulator {
    constructor() {
      this.container = document.getElementById('canvas-container');
      this.renderer = null;
      this.scene = null;
      this.camera = null;

      this.world = null;
      this.physics = null;
      this.sound = new SoundEngine();
      this.traffic = null;
      this.multiplayer = null;
      this.garage = null;

      this.playerModel = null;
      this.playerLightsOn = false;
      this.playerHazardsOn = false;

      // App & Mode State
      this.screen = 'loading'; // 'loading' | 'menu' | 'modes' | 'garage' | 'multiplayer' | 'settings' | 'playing'
      this.activeMode = 'freedrive';
      this.parkingLevelIdx = 0;
      this.timeOfDay = 'day';
      this.paused = false;

      // Camera State
      this.camModes = ['Chase', 'Far', 'Hood', 'Cockpit', 'Top-Down'];
      this.camIdx = 0;
      this.camOrbitYaw = 0;
      this.camPos = new THREE.Vector3();
      this.camLook = new THREE.Vector3();

      // Input State
      this.keys = new Set();
      this.touchInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
      this.wheelSteer = 0;
      this.wheelDragging = false;
      this.hornPressed = false;
      this.controlMode = 'auto';

      // Mission / Mode Runtime State
      this.missionTimer = 0;
      this.modeScore = 0;
      this.checkpointIdx = 0;
      this.driftCombo = 0;
      this.driftBankTimer = 0;
      this.nearMissCooldown = 0;
      this.parkingHoldTimer = 0;
      this.freedriveDistAccum = 0;
      this.activeZone = null;

      // 3D Mission Markers
      this.markerGroup = new THREE.Group();
      this.parkingBoxMesh = null;
      this.checkpointBeacon = null;

      // Timing
      this.lastTime = performance.now();
      this.elapsedSec = 0;
      this.clusterCtx = document.getElementById('cluster-canvas').getContext('2d');
      this.minimapCtx = document.getElementById('minimap-canvas').getContext('2d');

      this.boot();
    }

    async boot() {
      this.setLoading(15, 'Creating WebGL 3D Renderer...');
      this._initThree();

      await this._tickDelay(80);
      this.setLoading(38, 'Building Uzbekistan Open World (Tashkent & Andijan)...');
      this.world = WorldBuilder.buildWorld(this.scene);
      this.scene.add(this.markerGroup);
      this._buildMissionMarkers();

      await this._tickDelay(80);
      this.setLoading(62, 'Initializing 32 Chevrolet / GM Vehicles & Garage...');
      this.garage = new GarageManager(
        this.scene,
        (msg) => this.toast(msg),
        (carId) => this.spawnPlayerCar(carId, false)
      );
      this.physics = new VehiclePhysics(this.world);
      this.traffic = new TrafficManager(this.scene, this.world);
      this.multiplayer = new MultiplayerManager(this.scene, this.world);
      this.multiplayer.onRosterChange = (roster) => this._renderRoster(roster);

      await this._tickDelay(80);
      this.setLoading(85, 'Configuring Physics, Audio & Touch Controls...');
      this._applySavedSettings();
      this._initUIEvents();
      this._initInputs();
      this.garage.showPreviewCar(this.garage.save.selectedCarId);
      this.spawnPlayerCar(this.garage.save.selectedCarId, true);
      this.traffic.spawnTraffic(this.garage.save.settings.traffic);
      this.setTimeOfDay('day');

      await this._tickDelay(120);
      this.setLoading(100, 'Ready to Drive!');
      setTimeout(() => {
        document.getElementById('loading-screen').classList.add('hidden');
        this.showScreen('menu');
      }, 300);

      requestAnimationFrame((t) => this._loop(t));
    }

    _tickDelay(ms) {
      return new Promise((r) => setTimeout(r, ms));
    }

    setLoading(pct, text) {
      document.getElementById('loading-progress').style.width = pct + '%';
      document.getElementById('loading-percent').textContent = pct + '%';
      document.getElementById('loading-status').textContent = text;
    }

    _initThree() {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      this.container.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x88b4dc);
      this.scene.fog = new THREE.FogExp2(0x88b4dc, 0.0022);

      this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.25, 900);

      this.hemiLight = new THREE.HemisphereLight(0xdff0ff, 0x3b352c, 0.85);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xfff5e0, 1.35);
      this.sunLight.position.set(120, 180, 90);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.near = 20;
      this.sunLight.shadow.camera.far = 420;
      const d = 140;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.scene.add(this.sunLight);
      this.scene.add(this.sunLight.target);

      window.addEventListener('resize', () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      });
    }

    _buildMissionMarkers() {
      // Glowing Parking Zone Box
      const pGroup = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 6.2),
        new THREE.MeshBasicMaterial({ color: 0xf5d061, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
      );
      base.rotation.x = -Math.PI / 2;
      base.position.y = 0.08;
      pGroup.add(base);

      const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(3.2, 1.6, 6.2));
      this.parkingBorderMat = new THREE.LineBasicMaterial({ color: 0xf5d061 });
      const border = new THREE.LineSegments(borderGeo, this.parkingBorderMat);
      border.position.y = 0.85;
      pGroup.add(border);

      // Front arrow indicator inside bay
      const arrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 1.4, 4),
        new THREE.MeshBasicMaterial({ color: 0x30c48d })
      );
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(0, 0.35, 1.8);
      pGroup.add(arrow);

      pGroup.visible = false;
      this.parkingBoxMesh = pGroup;
      this.markerGroup.add(pGroup);

      // Checkpoint Ring Beacon for Racing / Time Trial
      const cpGroup = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(4.5, 0.28, 10, 32),
        new THREE.MeshBasicMaterial({ color: 0xf5d061 })
      );
      ring.position.y = 4.6;
      cpGroup.add(ring);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(4.2, 4.2, 18, 24, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xd4af37, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
      );
      beam.position.y = 9;
      cpGroup.add(beam);

      cpGroup.visible = false;
      this.checkpointBeacon = cpGroup;
      this.markerGroup.add(cpGroup);
    }

    spawnPlayerCar(carId, resetPosition = true) {
      const spec = Catalog.getCarById(carId);
      const custom = this.garage.getCarCustom(carId);

      if (this.playerModel) {
        this.scene.remove(this.playerModel.root);
      }
      this.playerModel = CarBuilder.buildCar(spec, custom, { lightweight: false });
      this.scene.add(this.playerModel.root);

      this.physics.configure(spec, custom);
      this.sound.setEngineProfile(spec.engineType);
      if (resetPosition) {
        this.physics.resetPose(0, -40, 0);
      }
      this.playerModel.root.position.set(this.physics.x, this.physics.y, this.physics.z);
      this.playerModel.root.rotation.y = this.physics.rot;
    }

    setTimeOfDay(tod) {
      this.timeOfDay = tod;
      document.querySelectorAll('[data-time]').forEach((b) => b.classList.toggle('active', b.dataset.time === tod));
      const hudTimeBtn = document.getElementById('btn-time-toggle');

      if (tod === 'day') {
        this.scene.background.setHex(0x88b4dc);
        this.scene.fog.color.setHex(0x88b4dc);
        this.scene.fog.density = 0.0020;
        this.sunLight.color.setHex(0xfff5e0);
        this.sunLight.intensity = 1.35;
        this.sunLight.position.set(120, 180, 90);
        this.hemiLight.intensity = 0.85;
        this.playerLightsOn = false;
        if (hudTimeBtn) hudTimeBtn.textContent = '☀ Day';
      } else if (tod === 'sunset') {
        this.scene.background.setHex(0xc96a48);
        this.scene.fog.color.setHex(0xc96a48);
        this.scene.fog.density = 0.0026;
        this.sunLight.color.setHex(0xff8e47);
        this.sunLight.intensity = 1.1;
        this.sunLight.position.set(-180, 55, 110);
        this.hemiLight.intensity = 0.62;
        this.playerLightsOn = true;
        if (hudTimeBtn) hudTimeBtn.textContent = '🌇 Sunset';
      } else {
        this.scene.background.setHex(0x090d18);
        this.scene.fog.color.setHex(0x090d18);
        this.scene.fog.density = 0.0034;
        this.sunLight.color.setHex(0x6d8bc2);
        this.sunLight.intensity = 0.35;
        this.sunLight.position.set(80, 140, -100);
        this.hemiLight.intensity = 0.34;
        this.playerLightsOn = true;
        if (hudTimeBtn) hudTimeBtn.textContent = '🌙 Night';
      }
      document.getElementById('btn-lights')?.classList.toggle('active', this.playerLightsOn);
    }

    showScreen(name) {
      this.screen = name;
      this.paused = false;

      const overlayIds = ['main-menu', 'modes-screen', 'garage-screen', 'multiplayer-screen', 'settings-screen'];
      overlayIds.forEach((id) => document.getElementById(id).classList.add('hidden'));
      document.getElementById('game-hud').classList.add('hidden');
      document.getElementById('pause-modal').classList.add('hidden');
      document.getElementById('result-modal').classList.add('hidden');

      const topBar = document.getElementById('top-bar');
      if (name === 'playing') {
        topBar.classList.add('hidden');
        document.getElementById('game-hud').classList.remove('hidden');
        this._updateTouchVisibility();
      } else {
        topBar.classList.remove('hidden');
        this.sound.updateDriving(false);
        this.sound.setHorn(false);
        const map = {
          menu: 'main-menu',
          modes: 'modes-screen',
          garage: 'garage-screen',
          multiplayer: 'multiplayer-screen',
          settings: 'settings-screen'
        };
        if (map[name]) document.getElementById(map[name]).classList.remove('hidden');
        document.querySelectorAll('.nav-pill').forEach((p) => p.classList.toggle('active', p.dataset.nav === name));
        if (name === 'garage') {
          this.garage.showPreviewCar(this.garage.previewCarId || this.garage.save.selectedCarId);
        }
        if (name === 'menu') {
          this.garage.refreshUI();
        }
      }
    }

    startMode(mode, levelIdx = 0) {
      this.sound.init();
      this.activeMode = mode;
      this.parkingLevelIdx = levelIdx;
      this.missionTimer = 0;
      this.modeScore = 0;
      this.checkpointIdx = 0;
      this.driftCombo = 0;
      this.driftBankTimer = 0;
      this.parkingHoldTimer = 0;

      this.spawnPlayerCar(this.garage.save.selectedCarId, false);
      this.physics.fuel = 100;
      this.physics.health = 100;
      this.traffic.clearRivals();
      this.parkingBoxMesh.visible = false;
      this.checkpointBeacon.visible = false;

      const modeTitleEl = document.getElementById('hud-mode-name');
      const objEl = document.getElementById('hud-objective');

      if (mode === 'freedrive') {
        this.physics.resetPose(0, -45, 0);
        modeTitleEl.textContent = 'FREE DRIVE';
        objEl.textContent = 'Explore Tashkent & Andijan • Visit Gas Stations, Dealership & Tuning';
      } else if (mode === 'parking') {
        const m = Catalog.PARKING_MISSIONS[levelIdx] || Catalog.PARKING_MISSIONS[0];
        this.physics.resetPose(m.start.x, m.start.z, m.start.rot);
        this.parkingBoxMesh.position.set(m.target.x, 0, m.target.z);
        this.parkingBoxMesh.rotation.y = m.target.rot;
        this.parkingBoxMesh.visible = true;
        this.missionTimer = m.timeLimit;
        modeTitleEl.textContent = `PARKING LVL ${m.id}`;
        objEl.textContent = m.hint;
      } else if (mode === 'racing') {
        const cps = Catalog.RACE_CHECKPOINTS;
        const dx = cps[1].x - cps[0].x;
        const dz = cps[1].z - cps[0].z;
        this.physics.resetPose(cps[0].x, cps[0].z, Math.atan2(dx, dz));
        this.checkpointIdx = 1;
        this.checkpointBeacon.position.set(cps[1].x, 0, cps[1].z);
        this.checkpointBeacon.visible = true;
        this.traffic.spawnRivals(cps);
        modeTitleEl.textContent = 'CITY RACING';
        objEl.textContent = 'Race through all 8 Tashkent checkpoints and finish 1st!';
      } else if (mode === 'highway') {
        this.physics.resetPose(-236, -180, 0);
        modeTitleEl.textContent = 'HIGHWAY DRIVING';
        objEl.textContent = 'Weave through Ring Highway traffic above 100 km/h for Near-Miss combos!';
      } else if (mode === 'drift') {
        this.physics.resetPose(-10, -25, 0.5);
        modeTitleEl.textContent = 'DRIFT MODE';
        objEl.textContent = 'Use Handbrake (Space) & throttle to chain long drifts!';
      } else if (mode === 'timetrial') {
        const cps = Catalog.TIME_TRIAL_CHECKPOINTS;
        const dx = cps[1].x - cps[0].x;
        const dz = cps[1].z - cps[0].z;
        this.physics.resetPose(cps[0].x, cps[0].z, Math.atan2(dx, dz));
        this.checkpointIdx = 1;
        this.missionTimer = 68;
        this.checkpointBeacon.position.set(cps[1].x, 0, cps[1].z);
        this.checkpointBeacon.visible = true;
        modeTitleEl.textContent = 'TIME TRIAL';
        objEl.textContent = 'Clear all 5 checkpoints across the Anhor Canal Bridge before time runs out!';
      }

      // Reset camera behind car
      const bx = this.physics.x - Math.sin(this.physics.rot) * 7;
      const bz = this.physics.z - Math.cos(this.physics.rot) * 7;
      this.camPos.set(bx, this.physics.y + 3.2, bz);
      this.camLook.set(this.physics.x, this.physics.y + 1, this.physics.z);

      this.showScreen('playing');
      this.toast(`${modeTitleEl.textContent} Started!`);
    }

    _initUIEvents() {
      // Populate parking levels dropdown
      const lvlSel = document.getElementById('parking-level-select');
      Catalog.PARKING_MISSIONS.forEach((m, idx) => {
        const opt = document.createElement('option');
        opt.value = idx;
        opt.textContent = `Lvl ${m.id}: ${m.title}`;
        lvlSel.appendChild(opt);
      });

      // Populate paint swatches
      const swatchBox = document.getElementById('paint-swatches');
      Catalog.PAINT_PALETTE.forEach((p) => {
        const btn = document.createElement('button');
        btn.className = 'swatch';
        btn.style.background = p.hex;
        btn.title = p.name;
        btn.dataset.hex = p.hex;
        btn.addEventListener('click', () => this.garage.applyUpgrade('color', p.hex, 0));
        swatchBox.appendChild(btn);
      });

      document.getElementById('custom-paint-picker').addEventListener('input', (e) => {
        this.garage.applyUpgrade('color', e.target.value, 0);
      });

      // Top Navigation & Home
      document.querySelectorAll('.nav-pill').forEach((btn) => {
        btn.addEventListener('click', () => this.showScreen(btn.dataset.nav));
      });
      document.getElementById('btn-home-logo').addEventListener('click', () => this.showScreen('menu'));
      document.querySelectorAll('.btn-close-screen').forEach((btn) => {
        btn.addEventListener('click', () => this.showScreen(btn.dataset.close || 'menu'));
      });

      // Main Menu Buttons
      document.getElementById('btn-quick-play').addEventListener('click', () => this.startMode(this.activeMode, this.parkingLevelIdx));
      document.getElementById('btn-open-modes').addEventListener('click', () => this.showScreen('modes'));
      document.getElementById('btn-open-garage').addEventListener('click', () => this.showScreen('garage'));
      document.getElementById('btn-menu-customize').addEventListener('click', () => {
        this.garage.showPreviewCar(this.garage.save.selectedCarId);
        this.showScreen('garage');
      });
      document.getElementById('btn-open-multiplayer').addEventListener('click', () => this.showScreen('multiplayer'));

      document.querySelectorAll('[data-time]').forEach((b) => {
        b.addEventListener('click', () => this.setTimeOfDay(b.dataset.time));
      });
      document.querySelectorAll('[data-trans]').forEach((b) => {
        b.addEventListener('click', () => this._setTransmission(b.dataset.trans));
      });

      // Mode Cards Launchers
      document.querySelectorAll('.mode-launch').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.mode;
          const lvl = mode === 'parking' ? parseInt(document.getElementById('parking-level-select').value, 10) || 0 : 0;
          this.startMode(mode, lvl);
        });
      });

      // Garage Tabs & Controls
      document.querySelectorAll('.gtab').forEach((tab) => {
        tab.addEventListener('click', () => {
          document.querySelectorAll('.gtab').forEach((t) => t.classList.remove('active'));
          document.querySelectorAll('.gtab-content').forEach((c) => c.classList.remove('active'));
          tab.classList.add('active');
          document.getElementById('gtab-' + tab.dataset.gtab).classList.add('active');
        });
      });

      const stageCosts = [0, 1800000, 3500000, 6200000];
      document.querySelectorAll('#engine-stage-btns .chip').forEach((b) => {
        b.addEventListener('click', () => {
          const st = +b.dataset.stage;
          this.garage.applyUpgrade('engineStage', st, stageCosts[st]);
        });
      });
      document.querySelectorAll('#susp-btns .chip').forEach((b) => {
        b.addEventListener('click', () => this.garage.applyUpgrade('suspension', +b.dataset.susp, 850000));
      });
      document.querySelectorAll('#rim-btns .chip').forEach((b) => {
        b.addEventListener('click', () => this.garage.applyUpgrade('rim', +b.dataset.rim, 1200000));
      });
      document.querySelectorAll('#spoiler-btns .chip').forEach((b) => {
        b.addEventListener('click', () => this.garage.applyUpgrade('spoiler', +b.dataset.spoiler, 950000));
      });
      document.querySelectorAll('#tint-btns .chip').forEach((b) => {
        b.addEventListener('click', () => this.garage.applyUpgrade('tint', +b.dataset.tint, 450000));
      });

      document.getElementById('btn-apply-plate').addEventListener('click', () => {
        const reg = document.getElementById('plate-region-input').value.trim() || '01';
        const num = document.getElementById('plate-text-input').value.trim() || 'A 777 AA';
        if (this.garage.applyUpgrade('plate', { region: reg, number: num }, 1200000)) {
          this.toast(`License plate ${reg} ${num} installed!`);
        }
      });
      document.querySelectorAll('.plate-preset').forEach((b) => {
        b.addEventListener('click', () => {
          document.getElementById('plate-region-input').value = b.dataset.reg;
          document.getElementById('plate-text-input').value = b.dataset.num;
        });
      });

      document.getElementById('btn-garage-buy-select').addEventListener('click', () => this.garage.buyOrSelectPreviewCar());
      document.getElementById('btn-garage-sell').addEventListener('click', () => this.garage.sellPreviewCar());
      document.getElementById('btn-garage-doors').addEventListener('click', () => this.garage.toggleDoors());
      document.getElementById('btn-garage-lights').addEventListener('click', () => this.garage.toggleLights());
      document.getElementById('btn-garage-rotate').addEventListener('click', (e) => {
        this.garage.autoSpin = !this.garage.autoSpin;
        e.target.classList.toggle('active', this.garage.autoSpin);
      });
      document.getElementById('btn-garage-drive').addEventListener('click', () => {
        if (!this.garage.isOwned(this.garage.previewCarId)) {
          if (!this.garage.buyOrSelectPreviewCar()) return;
        } else {
          this.garage.save.selectedCarId = this.garage.previewCarId;
          this.garage.persist();
        }
        this.startMode('freedrive');
      });

      // Carousel Filters & Nav
      document.querySelectorAll('.carousel-filters .chip').forEach((b) => {
        b.addEventListener('click', () => {
          document.querySelectorAll('.carousel-filters .chip').forEach((c) => c.classList.remove('active'));
          b.classList.add('active');
          this.garage.filter = b.dataset.filter;
          this.garage.renderCarousel();
        });
      });
      document.getElementById('car-search-input').addEventListener('input', (e) => {
        this.garage.searchTerm = e.target.value;
        this.garage.renderCarousel();
      });
      const carousel = document.getElementById('car-carousel');
      document.getElementById('btn-carousel-prev').addEventListener('click', () => carousel.scrollBy({ left: -360, behavior: 'smooth' }));
      document.getElementById('btn-carousel-next').addEventListener('click', () => carousel.scrollBy({ left: 360, behavior: 'smooth' }));

      // Multiplayer Lobby
      document.getElementById('btn-mp-join').addEventListener('click', () => {
        const nick = document.getElementById('mp-nickname').value.trim() || 'TashkentDriver';
        const room = document.getElementById('mp-room-code').value.trim() || 'UZ-TASHKENT-01';
        const ws = document.getElementById('mp-ws-url').value.trim();
        const bots = document.getElementById('mp-ai-peers').checked;
        this.multiplayer.joinRoom(room, nick, ws, bots);
        document.getElementById('mp-status-badge').textContent = 'CONNECTED: ' + room;
        this.toast(`Joined multiplayer room ${room}!`);
      });
      document.getElementById('btn-mp-launch').addEventListener('click', () => {
        if (!this.multiplayer.channel && !this.multiplayer.peers.size) {
          document.getElementById('btn-mp-join').click();
        }
        this.startMode('freedrive');
      });

      // Settings
      document.getElementById('set-quality').addEventListener('change', (e) => {
        this.garage.save.settings.quality = e.target.value;
        this.garage.persist();
        this._applyQuality(e.target.value);
      });
      document.getElementById('set-control-mode').addEventListener('change', (e) => {
        this.garage.save.settings.controlMode = e.target.value;
        this.controlMode = e.target.value;
        this.garage.persist();
        this._updateTouchVisibility();
      });
      document.getElementById('set-transmission').addEventListener('change', (e) => {
        this._setTransmission(e.target.value);
      });
      document.getElementById('set-volume').addEventListener('input', (e) => {
        const v = +e.target.value;
        this.garage.save.settings.volume = v;
        this.garage.persist();
        this.sound.setVolume(v / 100);
      });
      document.getElementById('set-traffic').addEventListener('change', (e) => {
        const count = parseInt(e.target.value, 10);
        this.garage.save.settings.traffic = count;
        this.garage.persist();
        this.traffic.spawnTraffic(count);
      });
      document.getElementById('btn-reset-save').addEventListener('click', () => {
        this.garage.resetSave();
        this.toast('Career save reset to starter Cobalt & 45,000,000 UZS.');
      });

      // HUD Buttons
      document.getElementById('btn-hud-pause').addEventListener('click', () => this.togglePause(true));
      document.getElementById('btn-cam').addEventListener('click', () => this.cycleCamera());
      document.getElementById('btn-lights').addEventListener('click', () => this.toggleLights());
      document.getElementById('btn-hazards').addEventListener('click', () => this.toggleHazards());
      document.getElementById('btn-doors').addEventListener('click', () => this.toggleDoors());
      document.getElementById('btn-trans-toggle').addEventListener('click', () => {
        this._setTransmission(this.physics.transmission === 'auto' ? 'manual' : 'auto');
      });
      document.getElementById('btn-time-toggle').addEventListener('click', () => {
        const order = ['day', 'sunset', 'night'];
        this.setTimeOfDay(order[(order.indexOf(this.timeOfDay) + 1) % 3]);
      });
      document.getElementById('btn-respawn').addEventListener('click', () => {
        this.physics.resetPose(0, -45, 0);
        this.toast('Vehicle respawned at Tashkent Center.');
      });
      document.getElementById('btn-gear-up').addEventListener('click', () => {
        if (this.physics.shiftUp()) this.sound.playShift();
      });
      document.getElementById('btn-gear-dn').addEventListener('click', () => {
        if (this.physics.shiftDown()) this.sound.playShift();
      });
      document.getElementById('btn-hud-prompt-action').addEventListener('click', () => this._triggerZoneAction());

      // Horn Hold Button
      const hornBtn = document.getElementById('btn-horn');
      hornBtn.addEventListener('pointerdown', () => { this.sound.init(); this.hornPressed = true; });
      hornBtn.addEventListener('pointerup', () => { this.hornPressed = false; });
      hornBtn.addEventListener('pointerleave', () => { this.hornPressed = false; });

      // Pause & Result Modals
      document.getElementById('btn-resume').addEventListener('click', () => this.togglePause(false));
      document.getElementById('btn-pause-repair').addEventListener('click', () => {
        if (this.garage.save.money >= 250000) {
          this.garage.addMoney(-250000);
          this.physics.health = 100;
          this.physics.fuel = 100;
          this.togglePause(false);
          this.toast('Vehicle repaired & refueled!');
        } else {
          this.toast('Need 250,000 UZS for roadside repair.');
        }
      });
      document.getElementById('btn-pause-garage').addEventListener('click', () => this.showScreen('garage'));
      document.getElementById('btn-pause-modes').addEventListener('click', () => this.showScreen('modes'));
      document.getElementById('btn-pause-menu').addEventListener('click', () => this.showScreen('menu'));

      document.getElementById('btn-result-next').addEventListener('click', () => {
        if (this.activeMode === 'parking') {
          const nextLvl = (this.parkingLevelIdx + 1) % Catalog.PARKING_MISSIONS.length;
          this.startMode('parking', nextLvl);
        } else {
          this.startMode(this.activeMode);
        }
      });
      document.getElementById('btn-result-garage').addEventListener('click', () => this.showScreen('garage'));
      document.getElementById('btn-result-menu').addEventListener('click', () => this.showScreen('menu'));
    }

    _initInputs() {
      window.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

        this.keys.add(e.code);
        if (this.screen !== 'playing') return;

        if (e.code === 'Escape') this.togglePause(!this.paused);
        if (this.paused) return;

        this.sound.init();
        if (e.code === 'KeyC') this.cycleCamera();
        if (e.code === 'KeyL') this.toggleLights();
        if (e.code === 'KeyB') this.toggleHazards();
        if (e.code === 'KeyO') this.toggleDoors();
        if (e.code === 'KeyM') this._setTransmission(this.physics.transmission === 'auto' ? 'manual' : 'auto');
        if (e.code === 'KeyR') this.physics.resetPose(0, -45, 0);
        if (e.code === 'KeyF') this._triggerZoneAction();
        if (e.code === 'KeyE' || e.code === 'ShiftLeft') {
          if (this.physics.shiftUp()) this.sound.playShift();
        }
        if (e.code === 'KeyQ' || e.code === 'ControlLeft') {
          if (this.physics.shiftDown()) this.sound.playShift();
        }
        if (e.code === 'KeyH') this.hornPressed = true;
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
        if (e.code === 'KeyH') this.hornPressed = false;
      });

      // Drag Orbit on Canvas (Garage turntable & Chase cam)
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      const cvs = this.renderer.domElement;
      cvs.addEventListener('pointerdown', (e) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
      });
      window.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;

        if (this.screen === 'garage') {
          this.garage.orbitYaw -= dx * 0.008;
          this.garage.orbitPitch = Math.max(0.08, Math.min(0.65, this.garage.orbitPitch + dy * 0.005));
        } else if (this.screen === 'playing' && this.camIdx <= 1) {
          this.camOrbitYaw -= dx * 0.006;
        }
      });
      window.addEventListener('pointerup', () => { dragging = false; });

      // Touch Buttons Bindings
      const bindHold = (id, onDown, onUp) => {
        const el = document.getElementById(id);
        el.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this.sound.init();
          el.classList.add('pressed');
          onDown();
        });
        const release = (e) => {
          e.preventDefault();
          el.classList.remove('pressed');
          onUp();
        };
        el.addEventListener('pointerup', release);
        el.addEventListener('pointercancel', release);
        el.addEventListener('pointerleave', release);
      };

      bindHold('touch-gas', () => { this.touchInput.throttle = 1; }, () => { this.touchInput.throttle = 0; });
      bindHold('touch-brake', () => { this.touchInput.brake = 1; }, () => { this.touchInput.brake = 0; });
      bindHold('touch-handbrake', () => { this.touchInput.handbrake = true; }, () => { this.touchInput.handbrake = false; });
      bindHold('touch-left', () => { this.touchInput.steer = 1; }, () => { if (this.touchInput.steer > 0) this.touchInput.steer = 0; });
      bindHold('touch-right', () => { this.touchInput.steer = -1; }, () => { if (this.touchInput.steer < 0) this.touchInput.steer = 0; });

      // Interactive Steering Wheel Control
      const wheelEl = document.getElementById('steering-wheel-disc');
      let startAng = 0;
      wheelEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.sound.init();
        this.wheelDragging = true;
        const rect = wheelEl.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        startAng = Math.atan2(e.clientY - cy, e.clientX - cx);
      });
      window.addEventListener('pointermove', (e) => {
        if (!this.wheelDragging) return;
        const rect = wheelEl.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        const ang = Math.atan2(e.clientY - cy, e.clientX - cx);
        let delta = ang - startAng;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        this.wheelSteer = Math.max(-1, Math.min(1, -delta / 1.35));
        wheelEl.style.transform = `rotate(${-this.wheelSteer * 135}deg)`;
      });
      window.addEventListener('pointerup', () => {
        if (this.wheelDragging) {
          this.wheelDragging = false;
          this.wheelSteer = 0;
          wheelEl.style.transform = 'rotate(0deg)';
        }
      });
    }

    _applySavedSettings() {
      const s = this.garage.save.settings;
      this._applyQuality(s.quality);
      this.controlMode = s.controlMode;
      this.sound.setVolume((s.volume ?? 75) / 100);
      this._setTransmission(s.transmission || 'auto');

      document.getElementById('set-quality').value = s.quality;
      document.getElementById('set-control-mode').value = s.controlMode;
      document.getElementById('set-transmission').value = s.transmission;
      document.getElementById('set-volume').value = s.volume;
      document.getElementById('set-traffic').value = s.traffic;
    }

    _applyQuality(q) {
      if (!this.renderer) return;
      if (q === 'high') {
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
      } else if (q === 'medium') {
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.4));
        this.renderer.shadowMap.enabled = true;
      } else {
        this.renderer.setPixelRatio(1);
        this.renderer.shadowMap.enabled = false;
      }
    }

    _setTransmission(mode) {
      this.physics.transmission = mode;
      this.garage.save.settings.transmission = mode;
      this.garage.persist();
      document.querySelectorAll('[data-trans]').forEach((b) => b.classList.toggle('active', b.dataset.trans === mode));
      const hudTrans = document.getElementById('hud-trans-mode');
      if (hudTrans) hudTrans.textContent = mode.toUpperCase();
      const sel = document.getElementById('set-transmission');
      if (sel) sel.value = mode;
    }

    _updateTouchVisibility() {
      const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
      const tc = document.getElementById('touch-controls');
      const wheelWrap = document.getElementById('steering-wheel-wrap');
      const btnWrap = document.getElementById('steer-buttons-wrap');

      if (this.controlMode === 'keyboard') {
        tc.classList.add('hidden');
      } else if (this.controlMode === 'wheel') {
        tc.classList.remove('hidden');
        wheelWrap.classList.remove('hidden');
        btnWrap.classList.add('hidden');
      } else if (this.controlMode === 'buttons' || isTouchDevice) {
        tc.classList.remove('hidden');
        wheelWrap.classList.add('hidden');
        btnWrap.classList.remove('hidden');
      } else {
        tc.classList.add('hidden');
      }
    }

    cycleCamera() {
      this.camIdx = (this.camIdx + 1) % this.camModes.length;
      this.camOrbitYaw = 0;
      document.getElementById('hud-cam-name').textContent = this.camModes[this.camIdx];
    }

    toggleLights() {
      this.playerLightsOn = !this.playerLightsOn;
      document.getElementById('btn-lights').classList.toggle('active', this.playerLightsOn);
    }

    toggleHazards() {
      this.playerHazardsOn = !this.playerHazardsOn;
      document.getElementById('btn-hazards').classList.toggle('active', this.playerHazardsOn);
    }

    toggleDoors() {
      if (!this.playerModel) return;
      this.playerModel.state.doorsOpen = !this.playerModel.state.doorsOpen;
      document.getElementById('btn-doors').classList.toggle('active', this.playerModel.state.doorsOpen);
    }

    togglePause(state) {
      this.paused = state;
      document.getElementById('pause-modal').classList.toggle('hidden', !state);
      if (state) this.sound.updateDriving(false);
    }

    _triggerZoneAction() {
      if (!this.activeZone) return;
      if (this.activeZone.type === 'fuel') {
        this.physics.fuel = 100;
        this.toast('Tank filled to 100% at ' + this.activeZone.name + '!');
      } else if (this.activeZone.type === 'tuning') {
        this.physics.health = 100;
        this.showScreen('garage');
        this.toast('Welcome to Uz-Tuning Pro! Vehicle repaired.');
      } else if (this.activeZone.type === 'dealership') {
        this.showScreen('garage');
        this.toast('Welcome to GM Uzbekistan Showroom!');
      }
    }

    _readPlayerInput() {
      const k = this.keys;
      const kbThrottle = (k.has('KeyW') || k.has('ArrowUp')) ? 1 : 0;
      const kbBrake = (k.has('KeyS') || k.has('ArrowDown')) ? 1 : 0;
      const kbSteer = ((k.has('KeyA') || k.has('ArrowLeft')) ? 1 : 0) - ((k.has('KeyD') || k.has('ArrowRight')) ? 1 : 0);
      const kbHand = k.has('Space');

      return {
        throttle: Math.max(kbThrottle, this.touchInput.throttle),
        brake: Math.max(kbBrake, this.touchInput.brake),
        steer: Math.max(-1, Math.min(1, kbSteer + this.touchInput.steer + this.wheelSteer)),
        handbrake: kbHand || this.touchInput.handbrake
      };
    }

    _loop(now) {
      requestAnimationFrame((t) => this._loop(t));
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.elapsedSec += dt;

      if (this.screen === 'garage') {
        this.garage.updatePreview(dt, this.elapsedSec);
        this._updateGarageCamera();
      } else if (this.screen === 'playing') {
        if (!this.paused) {
          this._updateGameplay(dt);
        }
        this._updateGameplayCamera(dt);
      } else {
        // Animated Menu Showcase circling Tashkent Center & Player Car
        const ang = this.elapsedSec * 0.18;
        this.camera.position.set(Math.sin(ang) * 14, 5.2, -40 + Math.cos(ang) * 14);
        this.camera.lookAt(0, 1.2, -40);
      }

      this.renderer.render(this.scene, this.camera);
    }

    _updateGarageCamera() {
      const o = this.garage.stageOrigin;
      const r = 6.2;
      const x = o.x + Math.sin(this.garage.orbitYaw) * Math.cos(this.garage.orbitPitch) * r;
      const y = o.y + 1.0 + Math.sin(this.garage.orbitPitch) * r;
      const z = o.z + Math.cos(this.garage.orbitYaw) * Math.cos(this.garage.orbitPitch) * r;
      this.camera.position.set(x, y, z);
      this.camera.lookAt(o.x, o.y + 0.85, o.z);
    }

    _updateGameplay(dt) {
      const input = this._readPlayerInput();
      const collidableTraffic = this.traffic.getAllCollidableVehicles();
      const res = this.physics.step(dt, input, collidableTraffic, this.activeMode === 'drift');

      if (res.shifted) this.sound.playShift();
      if (res.impact > 0.1) this.sound.playImpact(res.impact);

      // Update Player 3D Model
      this.playerModel.root.position.set(this.physics.x, this.physics.y, this.physics.z);
      this.playerModel.root.rotation.y = this.physics.rot;
      this.playerModel.updateVisuals(dt, {
        steerAngle: this.physics.steerAngle,
        wheelSpinDelta: (this.physics.forwardSpeed * dt) / (this.physics.carSpec.dims.wr || 0.32),
        braking: this.physics.isBraking,
        reversing: this.physics.isReversing,
        pitch: this.physics.pitch,
        roll: this.physics.roll,
        lightsOn: this.playerLightsOn,
        hazardsOn: this.playerHazardsOn,
        timeSec: this.elapsedSec
      });

      // Keep shadow frustum centered near player
      this.sunLight.position.set(this.physics.x + 80, 140, this.physics.z + 60);
      this.sunLight.target.position.set(this.physics.x, 0, this.physics.z);

      // Update Traffic & Multiplayer
      this.traffic.update(dt, this.physics, this.playerLightsOn, this.elapsedSec);
      const activeSpec = Catalog.getCarById(this.garage.save.selectedCarId);
      const activeCust = this.garage.getCarCustom(activeSpec.id);
      this.multiplayer.update(dt, this.physics, activeSpec.id, activeCust.color, this.playerLightsOn, this.elapsedSec, true);

      // Audio Update
      this.sound.updateDriving(
        true,
        this.physics.rpm,
        input.throttle,
        this.physics.slipRatio,
        this.physics.speedKmh,
        this.physics.isBraking
      );
      this.sound.setHorn(this.hornPressed);

      // Interactive World Zones (Fuel, Tuning, Dealership)
      this._checkZones();

      // Active Mode Logic
      this._updateGameMode(dt, res);

      // Update HUD
      this._updateHUD();
    }

    _checkZones() {
      let found = null;
      for (const z of this.world.zones) {
        const d = Math.hypot(this.physics.x - z.x, this.physics.z - z.z);
        if (d < z.radius) {
          found = z;
          break;
        }
      }
      this.activeZone = found;
      const prompt = document.getElementById('hud-prompt');
      if (found && this.physics.speedKmh < 12) {
        prompt.classList.remove('hidden');
        const txt = document.getElementById('hud-prompt-text');
        const btn = document.getElementById('btn-hud-prompt-action');
        if (found.type === 'fuel') {
          txt.textContent = `${found.name} — Press F to Refuel`;
          btn.textContent = 'REFUEL 100%';
        } else if (found.type === 'tuning') {
          txt.textContent = `${found.name} — Press F to Tune & Repair`;
          btn.textContent = 'OPEN TUNING';
        } else {
          txt.textContent = `${found.name} — Press F to Browse 32 Cars`;
          btn.textContent = 'SHOWROOM';
        }
      } else {
        prompt.classList.add('hidden');
      }
    }

    _updateGameMode(dt, res) {
      const comboBanner = document.getElementById('hud-combo-banner');
      comboBanner.classList.add('hidden');

      if (this.activeMode === 'freedrive') {
        this.missionTimer += dt;
        this.freedriveDistAccum += res.movedDist || 0;
        if (this.freedriveDistAccum > 120) {
          this.freedriveDistAccum -= 120;
          this.modeScore += 50000;
          this.garage.addMoney(50000);
        }
      } else if (this.activeMode === 'parking') {
        const m = Catalog.PARKING_MISSIONS[this.parkingLevelIdx];
        this.missionTimer -= dt;
        const dist = Math.hypot(this.physics.x - m.target.x, this.physics.z - m.target.z);
        let angDiff = Math.abs((this.physics.rot - m.target.rot) % (Math.PI * 2));
        if (angDiff > Math.PI) angDiff = Math.PI * 2 - angDiff;
        const aligned = dist < 1.9 && (angDiff < 0.28 || Math.abs(angDiff - Math.PI) < 0.28);

        this.parkingBorderMat.color.setHex(aligned ? 0x30c48d : 0xf5d061);
        if (aligned && this.physics.speedKmh < 2) {
          this.parkingHoldTimer += dt;
          comboBanner.classList.remove('hidden');
          document.getElementById('hud-combo-title').textContent = 'HOLD POSITION';
          document.getElementById('hud-combo-score').textContent = Math.min(100, Math.round((this.parkingHoldTimer / 1.1) * 100)) + '%';
          if (this.parkingHoldTimer >= 1.1) {
            const stars = this.physics.health >= 95 && this.missionTimer > m.timeLimit * 0.4 ? 3 : (this.physics.health >= 80 ? 2 : 1);
            const bonus = m.reward + stars * 250000;
            this.garage.addMoney(bonus);
            this.garage.addStars(stars);
            this._showResult('PARKING COMPLETE', m.title, stars, [
              `Time Left: ${this.missionTimer.toFixed(1)}s`,
              `Vehicle Condition: ${Math.round(this.physics.health)}%`,
              `Reward Earned: +${Catalog.formatUZS(bonus)} UZS`
            ]);
          }
        } else {
          this.parkingHoldTimer = 0;
        }

        if (this.missionTimer <= 0) {
          this._showResult('TIME EXPIRED', 'TRY AGAIN', 0, ['Out of time before locking into the bay.']);
        }
      } else if (this.activeMode === 'racing') {
        this.missionTimer += dt;
        const cps = Catalog.RACE_CHECKPOINTS;
        const target = cps[this.checkpointIdx];
        this.checkpointBeacon.rotation.y += dt * 1.5;

        if (Math.hypot(this.physics.x - target.x, this.physics.z - target.z) < 15) {
          this.checkpointIdx++;
          this.sound.playShift();
          if (this.checkpointIdx >= cps.length) {
            const aheadCount = this.traffic.rivals.filter((r) => r.lapsCompleted >= 1 || r.cpIdx >= cps.length - 1).length;
            const place = aheadCount + 1;
            const prize = place === 1 ? 5000000 : place === 2 ? 3000000 : 1500000;
            this.garage.addMoney(prize);
            const stars = place === 1 ? 3 : place === 2 ? 2 : 1;
            this.garage.addStars(stars);
            this._showResult('RACE FINISHED', `FINISHED #${place}`, stars, [
              `Race Time: ${this.missionTimer.toFixed(1)}s`,
              `Prize Money: +${Catalog.formatUZS(prize)} UZS`
            ]);
          } else {
            const nxt = cps[this.checkpointIdx];
            this.checkpointBeacon.position.set(nxt.x, 0, nxt.z);
          }
        }
      } else if (this.activeMode === 'highway') {
        this.missionTimer += dt;
        this.nearMissCooldown = Math.max(0, this.nearMissCooldown - dt);
        if (this.physics.speedKmh > 105) {
          this.modeScore += dt * this.physics.speedKmh * 15;
          if (this.nearMissCooldown <= 0) {
            for (const tv of this.traffic.agents) {
              const d = Math.hypot(this.physics.x - tv.x, this.physics.z - tv.z);
              if (d < 5.4) {
                this.nearMissCooldown = 1.2;
                this.modeScore += 250000;
                this.garage.addMoney(250000);
                comboBanner.classList.remove('hidden');
                document.getElementById('hud-combo-title').textContent = 'NEAR MISS!';
                document.getElementById('hud-combo-score').textContent = '+250,000 UZS';
                break;
              }
            }
          }
        }
      } else if (this.activeMode === 'drift') {
        this.missionTimer += dt;
        if (this.physics.isDrifting) {
          this.driftCombo += Math.round(this.physics.speedKmh * this.physics.slipRatio * dt * 32);
          this.driftBankTimer = 1.6;
          comboBanner.classList.remove('hidden');
          document.getElementById('hud-combo-title').textContent = 'DRIFTING';
          document.getElementById('hud-combo-score').textContent = '+' + Catalog.formatUZS(this.driftCombo);
        } else if (this.driftCombo > 0) {
          this.driftBankTimer -= dt;
          if (this.driftBankTimer <= 0) {
            const cash = this.driftCombo * 25;
            this.modeScore += this.driftCombo;
            this.garage.addMoney(cash);
            this.toast(`Drift Banked! +${Catalog.formatUZS(cash)} UZS`);
            this.driftCombo = 0;
          }
        }
      } else if (this.activeMode === 'timetrial') {
        this.missionTimer -= dt;
        const cps = Catalog.TIME_TRIAL_CHECKPOINTS;
        const target = cps[this.checkpointIdx];
        this.checkpointBeacon.rotation.y += dt * 1.5;

        if (Math.hypot(this.physics.x - target.x, this.physics.z - target.z) < 15) {
          this.checkpointIdx++;
          this.sound.playShift();
          if (this.checkpointIdx >= cps.length) {
            const stars = this.missionTimer > 22 ? 3 : this.missionTimer > 10 ? 2 : 1;
            const prize = stars * 1350000;
            this.garage.addMoney(prize);
            this.garage.addStars(stars);
            this._showResult('TIME TRIAL CLEAR', 'BRIDGE SPRINT COMPLETE', stars, [
              `Time Remaining: ${this.missionTimer.toFixed(1)}s`,
              `Reward: +${Catalog.formatUZS(prize)} UZS`
            ]);
          } else {
            this.checkpointBeacon.position.set(cps[this.checkpointIdx].x, 0, cps[this.checkpointIdx].z);
          }
        }
        if (this.missionTimer <= 0) {
          this._showResult('TIME UP', 'TIME TRIAL FAILED', 0, ['Reached checkpoint ' + this.checkpointIdx + ' of ' + cps.length]);
        }
      }
    }

    _showResult(tag, title, stars, lines) {
      this.paused = true;
      this.sound.updateDriving(false);
      document.getElementById('result-tag').textContent = tag;
      document.getElementById('result-title').textContent = title;
      document.getElementById('result-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      document.getElementById('result-stats').innerHTML = lines.join('<br>');
      document.getElementById('result-modal').classList.remove('hidden');
    }

    _updateGameplayCamera(dt) {
      const px = this.physics.x;
      const py = this.physics.y;
      const pz = this.physics.z;
      const rot = this.physics.rot + this.camOrbitYaw;
      const mode = this.camModes[this.camIdx];

      if (mode === 'Cockpit') {
        const worldPos = new THREE.Vector3();
        this.playerModel.cockpitAnchor.getWorldPosition(worldPos);
        this.camera.position.copy(worldPos);
        const lookAhead = new THREE.Vector3(
          px + Math.sin(this.physics.rot) * 18,
          py + 1.15,
          pz + Math.cos(this.physics.rot) * 18
        );
        this.camera.lookAt(lookAhead);
        return;
      }

      if (mode === 'Hood') {
        const hx = px + Math.sin(this.physics.rot) * 1.1;
        const hz = pz + Math.cos(this.physics.rot) * 1.1;
        this.camera.position.set(hx, py + 1.35, hz);
        this.camera.lookAt(px + Math.sin(this.physics.rot) * 24, py + 0.9, pz + Math.cos(this.physics.rot) * 24);
        return;
      }

      if (mode === 'Top-Down') {
        const desired = new THREE.Vector3(px, py + 24, pz - 4);
        this.camPos.lerp(desired, Math.min(1, dt * 8));
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(px, py, pz);
        return;
      }

      // Chase & Far Chase
      const dist = mode === 'Far' ? 10.5 : 6.8 + Math.min(1.8, this.physics.speedKmh / 140);
      const height = mode === 'Far' ? 4.4 : 2.85;
      const desired = new THREE.Vector3(
        px - Math.sin(rot) * dist,
        py + height,
        pz - Math.cos(rot) * dist
      );
      this.camPos.lerp(desired, Math.min(1, dt * 7.5));
      this.camLook.lerp(new THREE.Vector3(px, py + 1.1, pz), Math.min(1, dt * 11));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
    }

    _updateHUD() {
      document.getElementById('hud-speed').textContent = this.physics.speedKmh;
      const gText = this.physics.transmission === 'auto'
        ? (this.physics.autoMode === 'D' ? 'D' + this.physics.gear : this.physics.autoMode)
        : (this.physics.gear === -1 ? 'R' : this.physics.gear === 0 ? 'N' : String(this.physics.gear));
      document.getElementById('hud-gear').textContent = gText;

      document.getElementById('hud-fuel-bar').style.width = Math.round(this.physics.fuel) + '%';
      document.getElementById('hud-fuel-pct').textContent = Math.round(this.physics.fuel) + '%';
      document.getElementById('hud-dmg-bar').style.width = Math.round(this.physics.health) + '%';
      document.getElementById('hud-dmg-pct').textContent = Math.round(this.physics.health) + '%';

      const district = this.world.getDistrictName(this.physics.x, this.physics.z);
      document.getElementById('hud-district').textContent = district;
      document.getElementById('hud-metric3-val').textContent = district.split(' ')[0];

      // Mode metrics
      const m1L = document.getElementById('hud-metric1-label');
      const m1V = document.getElementById('hud-metric1-val');
      const m2L = document.getElementById('hud-metric2-label');
      const m2V = document.getElementById('hud-metric2-val');

      const sec = Math.max(0, Math.floor(this.missionTimer));
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      m1L.textContent = (this.activeMode === 'parking' || this.activeMode === 'timetrial') ? 'TIME LEFT' : 'SESSION';
      m1V.textContent = `${mm}:${ss}`;

      if (this.activeMode === 'parking') {
        const m = Catalog.PARKING_MISSIONS[this.parkingLevelIdx];
        const dist = Math.hypot(this.physics.x - m.target.x, this.physics.z - m.target.z);
        m2L.textContent = 'TO BAY';
        m2V.textContent = dist.toFixed(1) + ' m';
      } else if (this.activeMode === 'racing') {
        m2L.textContent = 'CHECKPOINT';
        m2V.textContent = `${this.checkpointIdx}/${Catalog.RACE_CHECKPOINTS.length - 1}`;
      } else if (this.activeMode === 'timetrial') {
        m2L.textContent = 'CHECKPOINT';
        m2V.textContent = `${this.checkpointIdx}/${Catalog.TIME_TRIAL_CHECKPOINTS.length - 1}`;
      } else if (this.activeMode === 'drift') {
        m2L.textContent = 'DRIFT PTS';
        m2V.textContent = Catalog.formatUZS(this.modeScore);
      } else {
        m2L.textContent = 'EARNED';
        m2V.textContent = Catalog.formatUZS(this.modeScore) + ' UZS';
      }

      this._drawClusterRPM();
      this._drawMinimap();
    }

    _drawClusterRPM() {
      const ctx = this.clusterCtx;
      const w = 220;
      const h = 118;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = 96;
      const r = 74;
      const start = Math.PI * 1.05;
      const end = Math.PI * 1.95;

      // Track Arc
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, end);
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.stroke();

      // Active RPM Arc
      const ratio = Math.min(1, Math.max(0, this.physics.rpm / this.physics.maxRpm));
      const curEnd = start + (end - start) * ratio;
      const grad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
      grad.addColorStop(0, '#b88a1e');
      grad.addColorStop(0.75, '#f5d061');
      grad.addColorStop(1, '#e5484d');
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, curEnd);
      ctx.lineWidth = 10;
      ctx.strokeStyle = grad;
      ctx.stroke();

      // Tick Marks
      for (let i = 0; i <= 8; i++) {
        const a = start + (i / 8) * (end - start);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
        ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
        ctx.lineWidth = 2;
        ctx.strokeStyle = i >= 7 ? '#e5484d' : '#d4af37';
        ctx.stroke();
      }
    }

    _drawMinimap() {
      const ctx = this.minimapCtx;
      const size = 144;
      const scale = 0.24; // 144px covers ~600m world
      ctx.clearRect(0, 0, size, size);

      ctx.fillStyle = '#0c1018';
      ctx.fillRect(0, 0, size, size);

      const toMap = (wx, wz) => ({
        x: size * 0.5 + wx * scale,
        y: size * 0.5 + wz * scale
      });

      // Draw Roads Grid
      ctx.strokeStyle = '#2c3344';
      ctx.lineWidth = 3.5;
      [-240, -120, 0, 120, 240].forEach((c) => {
        const p1 = toMap(-260, c);
        const p2 = toMap(260, c);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        const p3 = toMap(c, -260);
        const p4 = toMap(c, 260);
        ctx.beginPath();
        ctx.moveTo(p3.x, p3.y);
        ctx.lineTo(p4.x, p4.y);
        ctx.stroke();
      });

      // Anhor Canal
      ctx.strokeStyle = '#0e5e7a';
      ctx.lineWidth = 4;
      const c1 = toMap(-280, 195);
      const c2 = toMap(280, 195);
      ctx.beginPath();
      ctx.moveTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.stroke();

      // Interactive Zones (Green Fuel, Gold Tuning, Blue Dealership)
      this.world.zones.forEach((z) => {
        const p = toMap(z.x, z.z);
        ctx.fillStyle = z.type === 'fuel' ? '#30c48d' : (z.type === 'tuning' ? '#f5d061' : '#3b82f6');
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // AI Traffic dots
      ctx.fillStyle = '#9aa2b2';
      this.traffic.agents.forEach((a) => {
        const p = toMap(a.x, a.z);
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      });

      // Mission Target
      if (this.parkingBoxMesh.visible) {
        const p = toMap(this.parkingBoxMesh.position.x, this.parkingBoxMesh.position.z);
        ctx.fillStyle = '#30c48d';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.checkpointBeacon.visible) {
        const p = toMap(this.checkpointBeacon.position.x, this.checkpointBeacon.position.z);
        ctx.fillStyle = '#f5d061';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player Arrow
      const pp = toMap(this.physics.x, this.physics.z);
      ctx.save();
      ctx.translate(pp.x, pp.y);
      ctx.rotate(-this.physics.rot + Math.PI);
      ctx.fillStyle = '#f5d061';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.5, 5);
      ctx.lineTo(-4.5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _renderRoster(roster) {
      const list = document.getElementById('mp-roster-list');
      if (!list) return;
      list.innerHTML = '';
      roster.forEach((r) => {
        const row = document.createElement('div');
        row.className = 'mp-player-row';
        row.innerHTML = `
          <span><strong>${r.nick}</strong></span>
          <span class="badge-live">${r.isSelf ? 'HOST' : (r.isBot ? 'ONLINE SIM' : 'LIVE TAB')}</span>
        `;
        list.appendChild(row);
      });
    }

    toast(msg) {
      const box = document.getElementById('toast-container');
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => el.remove(), 3400);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.GMSim.app = new GMCarSimulator();
  });
})();
