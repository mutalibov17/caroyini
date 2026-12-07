/**
 * GM CAR PARKING SIMULATOR — Luxury Garage, Dealership & Persistent Economy
 */
window.GMSim = window.GMSim || {};

(() => {
  'use strict';

  const SAVE_KEY = 'gm_car_parking_sim_save_v1';

  class GarageManager {
    constructor(scene, onToast, onSelectActiveCar) {
      this.scene = scene;
      this.onToast = onToast;
      this.onSelectActiveCar = onSelectActiveCar;

      this.save = this.loadSave();
      this.previewCarId = this.save.selectedCarId;
      this.previewModel = null;
      this.autoSpin = true;
      this.filter = 'all';
      this.searchTerm = '';
      this.orbitYaw = 0.65;
      this.orbitPitch = 0.24;

      // Build Luxury Showroom Turntable Stage (located high above or isolated at x: 2000, z: 2000)
      this.stageOrigin = new THREE.Vector3(2000, 0, 2000);
      this.stageGroup = new THREE.Group();
      this.stageGroup.position.copy(this.stageOrigin);
      this.scene.add(this.stageGroup);
      this._buildShowroomStage();
    }

    getDefaultSave() {
      return {
        money: 45000000,
        stars: 0,
        selectedCarId: 'cobalt',
        owned: ['cobalt'],
        customs: {
          cobalt: {
            color: '#e9edf2',
            engineStage: 0,
            suspension: 0,
            rim: 0,
            spoiler: 0,
            tint: 1,
            plateRegion: '01',
            plateNumber: 'A 777 AA'
          }
        },
        settings: {
          quality: 'medium',
          controlMode: 'auto',
          transmission: 'auto',
          volume: 75,
          traffic: 10
        }
      };
    }

    loadSave() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return this.getDefaultSave();
        const parsed = JSON.parse(raw);
        return Object.assign(this.getDefaultSave(), parsed);
      } catch (_) {
        return this.getDefaultSave();
      }
    }

    persist() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
      } catch (_) {}
    }

    resetSave() {
      this.save = this.getDefaultSave();
      this.previewCarId = this.save.selectedCarId;
      this.persist();
      this.showPreviewCar(this.previewCarId);
      this.refreshUI();
    }

    getCarCustom(carId) {
      const spec = window.GMSim.Catalog.getCarById(carId);
      if (!this.save.customs[carId]) {
        this.save.customs[carId] = {
          color: spec.defaultColor,
          engineStage: 0,
          suspension: 0,
          rim: 0,
          spoiler: 0,
          tint: 1,
          plateRegion: '01',
          plateNumber: 'A 777 AA'
        };
      }
      return this.save.customs[carId];
    }

    isOwned(carId) {
      return this.save.owned.includes(carId);
    }

    _buildShowroomStage() {
      // Dark obsidian floor & rotating gold-rimmed turntable
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(24, 48),
        new THREE.MeshStandardMaterial({ color: 0x0b0d12, roughness: 0.28, metalness: 0.75 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      this.stageGroup.add(floor);

      this.turntable = new THREE.Group();
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(3.4, 3.6, 0.14, 48),
        new THREE.MeshStandardMaterial({ color: 0x161a24, roughness: 0.25, metalness: 0.8 })
      );
      pad.position.y = 0.07;
      pad.receiveShadow = true;
      this.turntable.add(pad);

      const goldRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.45, 0.045, 10, 64),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, emissive: 0x6b5110, emissiveIntensity: 0.4, metalness: 0.9, roughness: 0.2 })
      );
      goldRing.rotation.x = Math.PI / 2;
      goldRing.position.y = 0.14;
      this.turntable.add(goldRing);

      // Overhead Studio Ring Light
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(4.2, 0.08, 10, 64),
        new THREE.MeshBasicMaterial({ color: 0xf5d061 })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 4.6;
      this.stageGroup.add(halo);

      const spot = new THREE.SpotLight(0xfff5dc, 2.6, 26, Math.PI / 3.2, 0.4);
      spot.position.set(3, 8, 4);
      spot.target.position.copy(this.stageOrigin);
      this.stageGroup.add(spot);
      this.stageGroup.add(spot.target);

      const rimLight = new THREE.PointLight(0xd4af37, 1.5, 18);
      rimLight.position.set(-4, 2.5, -4);
      this.stageGroup.add(rimLight);

      this.stageGroup.add(this.turntable);
    }

    showPreviewCar(carId) {
      this.previewCarId = carId;
      if (this.previewModel) {
        this.turntable.remove(this.previewModel.root);
      }
      const spec = window.GMSim.Catalog.getCarById(carId);
      const custom = this.getCarCustom(carId);
      this.previewModel = window.GMSim.CarBuilder.buildCar(spec, custom, { lightweight: false });
      this.previewModel.root.position.y = 0.14;
      this.previewModel.state.lightsOn = true;
      this.turntable.add(this.previewModel.root);
      this.refreshUI();
    }

    updatePreview(dt, timeSec) {
      if (this.autoSpin) {
        this.turntable.rotation.y += dt * 0.35;
      }
      if (this.previewModel) {
        this.previewModel.updateVisuals(dt, {
          lightsOn: this.previewModel.state.lightsOn,
          timeSec
        });
      }
    }

    toggleDoors() {
      if (!this.previewModel) return;
      this.previewModel.state.doorsOpen = !this.previewModel.state.doorsOpen;
    }

    toggleLights() {
      if (!this.previewModel) return;
      this.previewModel.state.lightsOn = !this.previewModel.state.lightsOn;
    }

    buyOrSelectPreviewCar() {
      const spec = window.GMSim.Catalog.getCarById(this.previewCarId);
      if (this.isOwned(spec.id)) {
        this.save.selectedCarId = spec.id;
        this.persist();
        this.onToast(`${spec.name} selected as your active vehicle!`);
        if (this.onSelectActiveCar) this.onSelectActiveCar(spec.id);
        this.refreshUI();
        return true;
      }

      if (this.save.money < spec.price) {
        this.onToast(`Insufficient funds! Need ${window.GMSim.Catalog.formatUZS(spec.price)} UZS.`);
        return false;
      }

      this.save.money -= spec.price;
      this.save.owned.push(spec.id);
      this.save.selectedCarId = spec.id;
      this.getCarCustom(spec.id);
      this.persist();
      this.onToast(`Purchased ${spec.name} for ${window.GMSim.Catalog.formatUZS(spec.price)} UZS!`);
      if (this.onSelectActiveCar) this.onSelectActiveCar(spec.id);
      this.refreshUI();
      return true;
    }

    sellPreviewCar() {
      const spec = window.GMSim.Catalog.getCarById(this.previewCarId);
      if (!this.isOwned(spec.id)) return;
      if (this.save.owned.length <= 1) {
        this.onToast('Cannot sell your only vehicle!');
        return;
      }
      const refund = Math.round(spec.price * 0.72);
      this.save.money += refund;
      this.save.owned = this.save.owned.filter((id) => id !== spec.id);
      if (this.save.selectedCarId === spec.id) {
        this.save.selectedCarId = this.save.owned[0];
        if (this.onSelectActiveCar) this.onSelectActiveCar(this.save.selectedCarId);
      }
      this.persist();
      this.onToast(`Sold ${spec.name} for +${window.GMSim.Catalog.formatUZS(refund)} UZS`);
      this.refreshUI();
    }

    applyUpgrade(type, value, cost = 0) {
      const spec = window.GMSim.Catalog.getCarById(this.previewCarId);
      if (!this.isOwned(spec.id)) {
        this.onToast('Buy this vehicle first to customize it!');
        return false;
      }
      if (cost > 0 && this.save.money < cost) {
        this.onToast(`Need ${window.GMSim.Catalog.formatUZS(cost)} UZS for this upgrade!`);
        return false;
      }
      const custom = this.getCarCustom(spec.id);
      if (cost > 0) this.save.money -= cost;

      if (type === 'color') {
        custom.color = value;
        this.previewModel?.setBodyColor(value);
      } else if (type === 'engineStage') {
        custom.engineStage = value;
      } else if (type === 'suspension') {
        custom.suspension = value;
        this.previewModel?.applySuspensionPreset(value);
      } else if (type === 'rim') {
        custom.rim = value;
        this.previewModel?.setRimStyle(value);
      } else if (type === 'spoiler') {
        custom.spoiler = value;
        this.previewModel?.applySpoiler(value);
      } else if (type === 'tint') {
        custom.tint = value;
        this.previewModel?.setWindowTint(value);
      } else if (type === 'plate') {
        custom.plateRegion = value.region;
        custom.plateNumber = value.number;
        this.previewModel?.setLicensePlate(value.region, value.number);
      }

      this.persist();
      if (this.save.selectedCarId === spec.id && this.onSelectActiveCar) {
        this.onSelectActiveCar(spec.id);
      }
      this.refreshUI();
      return true;
    }

    addMoney(amount) {
      this.save.money += Math.round(amount);
      this.persist();
      this.refreshCurrencyUI();
    }

    addStars(count) {
      this.save.stars += count;
      this.persist();
      this.refreshCurrencyUI();
    }

    refreshCurrencyUI() {
      const moneyEl = document.getElementById('player-money');
      const starsEl = document.getElementById('player-stars');
      if (moneyEl) moneyEl.textContent = window.GMSim.Catalog.formatUZS(this.save.money);
      if (starsEl) starsEl.textContent = this.save.stars;
    }

    refreshUI() {
      this.refreshCurrencyUI();
      const Cat = window.GMSim.Catalog;
      const spec = Cat.getCarById(this.previewCarId);
      const custom = this.getCarCustom(spec.id);
      const owned = this.isOwned(spec.id);
      const isActive = this.save.selectedCarId === spec.id;

      // Update Menu active car banner
      const activeSpec = Cat.getCarById(this.save.selectedCarId);
      const activeCust = this.getCarCustom(activeSpec.id);
      const activeHp = Math.round(activeSpec.hp * [1, 1.2, 1.45, 1.75][activeCust.engineStage || 0]);
      const menuName = document.getElementById('menu-car-name');
      const menuSpecs = document.getElementById('menu-car-specs');
      if (menuName) menuName.textContent = activeSpec.name;
      if (menuSpecs) menuSpecs.textContent = `${activeHp} HP • ${activeSpec.drivetrain} • Plate ${activeCust.plateRegion} ${activeCust.plateNumber}`;

      // Garage Header
      document.getElementById('garage-car-category').textContent = `${spec.category.toUpperCase()} • ${spec.drivetrain}`;
      document.getElementById('garage-car-name').textContent = spec.name;

      const statusEl = document.getElementById('garage-car-status');
      if (isActive) {
        statusEl.textContent = 'ACTIVE';
        statusEl.classList.remove('locked');
      } else if (owned) {
        statusEl.textContent = 'OWNED';
        statusEl.classList.remove('locked');
      } else {
        statusEl.textContent = Cat.formatUZS(spec.price) + ' UZS';
        statusEl.classList.add('locked');
      }

      // Spec Bars
      const stageMult = [1, 1.2, 1.45, 1.75][custom.engineStage || 0];
      const hp = Math.round(spec.hp * stageMult);
      const spd = Math.round(spec.topSpeed * (1 + (custom.engineStage || 0) * 0.08));
      const hdl = Math.min(100, spec.handling + (custom.suspension === 1 ? 5 : custom.suspension === 2 ? 9 : 0));

      document.getElementById('spec-power').style.width = Math.min(100, (hp / 700) * 100) + '%';
      document.getElementById('spec-power-val').textContent = hp + ' HP';
      document.getElementById('spec-speed').style.width = Math.min(100, (spd / 340) * 100) + '%';
      document.getElementById('spec-speed-val').textContent = spd + ' km/h';
      document.getElementById('spec-handling').style.width = hdl + '%';
      document.getElementById('spec-handling-val').textContent = hdl;
      document.getElementById('spec-braking').style.width = spec.braking + '%';
      document.getElementById('spec-braking-val').textContent = spec.braking;

      // Primary Buy/Select/Sell Buttons
      const buyBtn = document.getElementById('btn-garage-buy-select');
      const sellBtn = document.getElementById('btn-garage-sell');
      if (isActive) {
        buyBtn.textContent = '✓ SELECTED';
      } else if (owned) {
        buyBtn.textContent = 'SELECT VEHICLE';
      } else {
        buyBtn.textContent = `BUY • ${Cat.formatUZS(spec.price)} UZS`;
      }
      sellBtn.style.display = owned && this.save.owned.length > 1 ? 'inline-flex' : 'none';

      // Sync Upgrade chip active states
      const stageNames = ['Stock', 'Stage 1', 'Stage 2', 'Stage 3 Turbo'];
      const suspNames = ['Comfort', 'Sport (-25mm)', 'Track (-45mm)', 'Off-Road (+40mm)'];
      const rimNames = ['GM Stock', 'Sport 5-Spoke', 'BBS Mesh', 'Gold Forged', 'Off-Road Bead'];
      const spoilerNames = ['None', 'Lip', 'Sport Wing', 'GT Carbon'];
      const tintNames = ['Clear', '35% Smoke', '75% Dark', '95% Limo'];

      document.getElementById('engine-stage-label').textContent = stageNames[custom.engineStage || 0];
      document.getElementById('susp-label').textContent = suspNames[custom.suspension || 0];
      document.getElementById('rim-label').textContent = rimNames[custom.rim || 0];
      document.getElementById('spoiler-label').textContent = spoilerNames[custom.spoiler || 0];
      document.getElementById('tint-label').textContent = tintNames[custom.tint || 0];

      document.querySelectorAll('#engine-stage-btns .chip').forEach((b) => b.classList.toggle('active', +b.dataset.stage === (custom.engineStage || 0)));
      document.querySelectorAll('#susp-btns .chip').forEach((b) => b.classList.toggle('active', +b.dataset.susp === (custom.suspension || 0)));
      document.querySelectorAll('#rim-btns .chip').forEach((b) => b.classList.toggle('active', +b.dataset.rim === (custom.rim || 0)));
      document.querySelectorAll('#spoiler-btns .chip').forEach((b) => b.classList.toggle('active', +b.dataset.spoiler === (custom.spoiler || 0)));
      document.querySelectorAll('#tint-btns .chip').forEach((b) => b.classList.toggle('active', +b.dataset.tint === (custom.tint || 0)));

      document.getElementById('plate-region-input').value = custom.plateRegion || '01';
      document.getElementById('plate-text-input').value = custom.plateNumber || 'A 777 AA';
      document.getElementById('custom-paint-picker').value = custom.color || spec.defaultColor;

      document.querySelectorAll('#paint-swatches .swatch').forEach((sw) => {
        sw.classList.toggle('active', sw.dataset.hex.toLowerCase() === (custom.color || spec.defaultColor).toLowerCase());
      });

      this.renderCarousel();
    }

    renderCarousel() {
      const container = document.getElementById('car-carousel');
      if (!container) return;
      const Cat = window.GMSim.Catalog;
      const term = this.searchTerm.trim().toLowerCase();

      const filtered = Cat.GM_CARS.filter((c) => {
        if (this.filter === 'owned' && !this.isOwned(c.id)) return false;
        if (this.filter !== 'all' && this.filter !== 'owned' && c.category !== this.filter) return false;
        if (term && !c.name.toLowerCase().includes(term)) return false;
        return true;
      });

      container.innerHTML = '';
      filtered.forEach((car) => {
        const owned = this.isOwned(car.id);
        const cust = this.getCarCustom(car.id);
        const card = document.createElement('div');
        card.className = 'car-card' + (car.id === this.previewCarId ? ' active' : '');
        const thumbUrl = window.GMSim.Textures.createCarThumbnail(car, cust.color || car.defaultColor);

        card.innerHTML = `
          <img class="car-thumb" src="${thumbUrl}" alt="${car.name}" />
          <div class="car-card-name">${car.name}</div>
          <div class="car-card-meta">
            <span>${car.hp} HP</span>
            <span class="${owned ? 'car-card-owned' : ''}">${owned ? 'OWNED' : (car.price / 1000000).toFixed(1) + 'M'}</span>
          </div>
        `;
        card.addEventListener('click', () => this.showPreviewCar(car.id));
        container.appendChild(card);
      });
    }
  }

  window.GMSim.GarageManager = GarageManager;
})();
