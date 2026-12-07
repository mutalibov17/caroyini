/**
 * GM CAR PARKING SIMULATOR — Uzbekistan-Inspired Open World Builder
 * Features Tashkent Downtown, Chorsu Dome, Tashkent TV Tower, Andijan Mahalla,
 * Ring Highway, Anhor Canal & Arch Bridge, Parking Lots, Gas Stations,
 * GM Dealerships, and Uz-Tuning Garages.
 */
window.GMSim = window.GMSim || {};

(() => {
  'use strict';

  function buildWorld(scene) {
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const colliders = []; // { minX, maxX, minZ, maxZ, tag }
    const zones = []; // { x, z, radius, type, name }
    const streetLights = [];

    const Tex = window.GMSim.Textures;

    function addCollider(cx, cz, w, d, tag = 'building') {
      colliders.push({
        minX: cx - w * 0.5,
        maxX: cx + w * 0.5,
        minZ: cz - d * 0.5,
        maxZ: cz + d * 0.5,
        tag
      });
    }

    // 1. Base Ground & Grass/Desert Plains (1400m x 1400m)
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x263228, roughness: 0.95 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    worldGroup.add(ground);

    // Urban Concrete Plaza Base (center 660x660)
    const urbanMat = new THREE.MeshStandardMaterial({ color: 0x32363e, roughness: 0.9 });
    const urbanPad = new THREE.Mesh(new THREE.PlaneGeometry(680, 680), urbanMat);
    urbanPad.rotation.x = -Math.PI / 2;
    urbanPad.position.y = 0.02;
    urbanPad.receiveShadow = true;
    worldGroup.add(urbanPad);

    // 2. Road Network (Tashkent Boulevards & Ring Highway)
    const asphaltMat = new THREE.MeshStandardMaterial({
      map: Tex.createAsphaltTexture(),
      roughness: 0.85,
      metalness: 0.05
    });
    const lineWhiteMat = new THREE.MeshBasicMaterial({ color: 0xe6eaf0 });
    const lineGoldMat = new THREE.MeshBasicMaterial({ color: 0xd4af37 });

    function buildRoad(x1, z1, x2, z2, width = 14) {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const cx = (x1 + x2) * 0.5;
      const cz = (z1 + z2) * 0.5;
      const ang = Math.atan2(dx, dz);

      const road = new THREE.Mesh(new THREE.PlaneGeometry(width, len), asphaltMat);
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = ang;
      road.position.set(cx, 0.045, cz);
      road.receiveShadow = true;
      worldGroup.add(road);

      // Center double-gold divider
      const divider = new THREE.Mesh(new THREE.PlaneGeometry(0.35, len), lineGoldMat);
      divider.rotation.x = -Math.PI / 2;
      divider.rotation.z = ang;
      divider.position.set(cx, 0.055, cz);
      worldGroup.add(divider);

      // Dashed lane markings
      const dashCount = Math.floor(len / 12);
      const dashGeo = new THREE.PlaneGeometry(0.18, 4.5);
      for (let i = 0; i < dashCount; i++) {
        const t = (i + 0.5) / dashCount - 0.5;
        [-width * 0.25, width * 0.25].forEach((offset) => {
          const dMesh = new THREE.Mesh(dashGeo, lineWhiteMat);
          dMesh.rotation.x = -Math.PI / 2;
          dMesh.rotation.z = ang;
          dMesh.position.set(
            cx + Math.cos(ang) * offset + Math.sin(ang) * (t * len),
            0.055,
            cz - Math.sin(ang) * offset + Math.cos(ang) * (t * len)
          );
          worldGroup.add(dMesh);
        });
      }
    }

    // Major East-West & North-South Avenues + Ring Highway (±240)
    const roadCoords = [-240, -120, 0, 120, 240];
    roadCoords.forEach((coord) => {
      const w = Math.abs(coord) === 240 ? 18 : 14;
      buildRoad(-280, coord, 280, coord, w);
      buildRoad(coord, -280, coord, 280, w);
    });

    // Highway Outer Guardrails
    const railMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c4, metalness: 0.7, roughness: 0.35 });
    [
      { x: 0, z: -252, w: 540, d: 0.6 },
      { x: 0, z: 252, w: 540, d: 0.6 },
      { x: -252, z: 0, w: 0.6, d: 540 },
      { x: 252, z: 0, w: 0.6, d: 540 }
    ].forEach((r) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(r.w, 1.0, r.d), railMat);
      mesh.position.set(r.x, 0.5, r.z);
      worldGroup.add(mesh);
      addCollider(r.x, r.z, r.w, r.d, 'guardrail');
    });

    // 3. Anhor Canal & Elevated Tashkent Arch Bridge (along z = 195)
    const canalMat = new THREE.MeshStandardMaterial({
      color: 0x0e5e7a,
      metalness: 0.65,
      roughness: 0.15
    });
    const canal = new THREE.Mesh(new THREE.PlaneGeometry(760, 28), canalMat);
    canal.rotation.x = -Math.PI / 2;
    canal.position.set(0, 0.03, 195);
    worldGroup.add(canal);

    // Canal Concrete Embankments
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x676f7d, roughness: 0.85 });
    [-15, 15].forEach((dz) => {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(760, 0.7, 1.5), concreteMat);
      bank.position.set(0, 0.35, 195 + dz);
      worldGroup.add(bank);
    });

    // Elevated Arch Bridges at x = -240, -120, 0, 120, 240 across z = 195
    function getBridgeElevation(x, z) {
      const onBridgeLane =
        Math.abs(x - 0) < 9 ||
        Math.abs(x + 120) < 9 ||
        Math.abs(x - 120) < 9 ||
        Math.abs(x + 240) < 11 ||
        Math.abs(x - 240) < 11;
      if (!onBridgeLane) return 0;
      const dist = Math.abs(z - 195);
      if (dist > 28) return 0;
      const t = 1 - dist / 28;
      return Math.sin(t * Math.PI * 0.5) * 3.2;
    }

    [-240, -120, 0, 120, 240].forEach((bx) => {
      const bw = Math.abs(bx) === 240 ? 18 : 14;
      const segs = 14;
      for (let i = 0; i < segs; i++) {
        const zA = 195 - 28 + (i / segs) * 56;
        const zB = 195 - 28 + ((i + 1) / segs) * 56;
        const zMid = (zA + zB) * 0.5;
        const hA = getBridgeElevation(bx, zA);
        const hB = getBridgeElevation(bx, zB);
        const hMid = (hA + hB) * 0.5;
        const slope = Math.atan2(hB - hA, zB - zA);
        const segLen = Math.hypot(zB - zA, hB - hA) + 0.15;

        const deck = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.45, segLen), asphaltMat);
        deck.position.set(bx, hMid - 0.15, zMid);
        deck.rotation.x = -slope;
        deck.receiveShadow = true;
        worldGroup.add(deck);
      }

      // Golden Bridge Arches on Central Bridge (x=0)
      if (bx === 0) {
        const archMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });
        [-bw * 0.52, bw * 0.52].forEach((ox) => {
          const arch = new THREE.Mesh(new THREE.TorusGeometry(15, 0.45, 8, 28, Math.PI), archMat);
          arch.rotation.y = Math.PI / 2;
          arch.position.set(bx + ox, 2.8, 195);
          worldGroup.add(arch);
        });
      }
    });

    // 4. Amir Temur Monumental Roundabout (Center x:0, z:0)
    const plazaRing = new THREE.Mesh(new THREE.CylinderGeometry(13, 13.5, 0.45, 32), concreteMat);
    plazaRing.position.set(0, 0.22, 0);
    worldGroup.add(plazaRing);
    addCollider(0, 0, 22, 22, 'monument');

    const lawn = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 0.5, 32), groundMat);
    lawn.position.set(0, 0.25, 0);
    worldGroup.add(lawn);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.0, 5.5, 16), new THREE.MeshStandardMaterial({ color: 0xded8cc, roughness: 0.4 }));
    pedestal.position.set(0, 3.0, 0);
    pedestal.castShadow = true;
    worldGroup.add(pedestal);

    const statueGold = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 1), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 }));
    statueGold.position.set(0, 7.2, 0);
    worldGroup.add(statueGold);

    // 5. Tashkent Modern Downtown Skyscrapers & TV Tower
    const glassTex1 = Tex.createGlassBuildingTexture('#1f3b5c');
    const glassTex2 = Tex.createGlassBuildingTexture('#2c445c');
    const towerMat1 = new THREE.MeshStandardMaterial({ map: glassTex1, metalness: 0.65, roughness: 0.25 });
    const towerMat2 = new THREE.MeshStandardMaterial({ map: glassTex2, metalness: 0.65, roughness: 0.25 });

    const skyscrapers = [
      { x: -62, z: -170, w: 28, h: 68, d: 28 },
      { x: -175, z: -62, w: 30, h: 54, d: 26 },
      { x: -175, z: -175, w: 32, h: 74, d: 32 },
      { x: 62, z: -62, w: 26, h: 48, d: 26 },
      { x: 62, z: 62, w: 28, h: 52, d: 28 },
      { x: -62, z: 62, w: 26, h: 46, d: 26 },
      { x: -175, z: 140, w: 26, h: 42, d: 24 },
      { x: 175, z: -175, w: 28, h: 58, d: 28 }
    ];

    skyscrapers.forEach((b, idx) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), idx % 2 === 0 ? towerMat1 : towerMat2);
      mesh.position.set(b.x, b.h * 0.5, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      worldGroup.add(mesh);

      // Gold Crown Trim
      const crown = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 1.2, b.d + 0.6), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 }));
      crown.position.set(b.x, b.h + 0.4, b.z);
      worldGroup.add(crown);

      addCollider(b.x, b.z, b.w, b.d, 'skyscraper');
    });

    // Tashkent TV Tower Landmark (x: -45, z: -215)
    const tvGroup = new THREE.Group();
    tvGroup.position.set(-45, 0, -215);
    const tvBase = new THREE.Mesh(new THREE.ConeGeometry(12, 30, 8), concreteMat);
    tvBase.position.y = 15;
    tvGroup.add(tvBase);
    const tvShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4.2, 85, 12), concreteMat);
    tvShaft.position.y = 55;
    tvGroup.add(tvShaft);
    const tvPod = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 6.5, 9, 16), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.2 }));
    tvPod.position.y = 74;
    tvGroup.add(tvPod);
    const tvSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.4, 38, 8), railMat);
    tvSpire.position.y = 115;
    tvGroup.add(tvSpire);
    worldGroup.add(tvGroup);
    addCollider(-45, -215, 22, 22, 'landmark');

    // 6. Chorsu Turquoise Dome & Mall Parking Plaza (x: -75, z: -80)
    const chorsuDome = new THREE.Mesh(
      new THREE.SphereGeometry(18, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ map: Tex.createChorsuDomeTexture(), roughness: 0.35, metalness: 0.2 })
    );
    chorsuDome.position.set(-75, 10, -108);
    chorsuDome.castShadow = true;
    worldGroup.add(chorsuDome);
    const chorsuDrum = new THREE.Mesh(new THREE.CylinderGeometry(18, 18.5, 11, 24), concreteMat);
    chorsuDrum.position.set(-75, 5.5, -108);
    worldGroup.add(chorsuDrum);
    addCollider(-75, -108, 36, 36, 'chorsu');

    // Parking Lots Helper (Draws striped parking bays + wheel stops)
    function buildParkingLot(cx, cz, rows, cols, spacingX = 4.6, spacingZ = 8.2) {
      const lotW = cols * spacingX + 8;
      const lotD = rows * spacingZ + 8;
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(lotW, lotD), asphaltMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(cx, 0.04, cz);
      pad.receiveShadow = true;
      worldGroup.add(pad);

      const lineGeo = new THREE.PlaneGeometry(0.16, 5.4);
      const stopGeo = new THREE.BoxGeometry(2.4, 0.16, 0.25);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const lx = cx - (cols * spacingX) * 0.5 + c * spacingX;
          const lz = cz - ((rows - 1) * spacingZ) * 0.5 + r * spacingZ;
          const line = new THREE.Mesh(lineGeo, lineGoldMat);
          line.rotation.x = -Math.PI / 2;
          line.position.set(lx, 0.058, lz);
          worldGroup.add(line);

          if (c < cols) {
            const stop = new THREE.Mesh(stopGeo, concreteMat);
            stop.position.set(lx + spacingX * 0.5, 0.08, lz - 2.3);
            worldGroup.add(stop);
          }
        }
      }
    }

    // Mall Parking Lot, Mustaqillik VIP Lot, & Andijan Market Lot
    buildParkingLot(-72, -74, 2, 7);
    buildParkingLot(56, -180, 2, 6);
    buildParkingLot(265, 88, 2, 5);

    // 7. Andijan-Inspired Neighborhood (Mahalla: x 150..290, z 30..180)
    const mahallaMat = new THREE.MeshStandardMaterial({ map: Tex.createMahallaTexture(), roughness: 0.85 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0x9c4b32, roughness: 0.8 });
    const mahallaHouses = [
      { x: 175, z: 55, w: 18, h: 7, d: 14 },
      { x: 215, z: 55, w: 16, h: 8, d: 14 },
      { x: 175, z: 100, w: 18, h: 7, d: 15 },
      { x: 225, z: 105, w: 18, h: 7, d: 14 },
      { x: 175, z: 155, w: 16, h: 7, d: 16 },
      { x: 265, z: 145, w: 20, h: 8, d: 16 }
    ];
    mahallaHouses.forEach((h) => {
      const body = new THREE.Mesh(new THREE.BoxGeometry(h.w, h.h, h.d), mahallaMat);
      body.position.set(h.x, h.h * 0.5, h.z);
      body.castShadow = true;
      body.receiveShadow = true;
      worldGroup.add(body);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(h.w, h.d) * 0.72, 3.2, 4), terracottaMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(h.x, h.h + 1.6, h.z);
      worldGroup.add(roof);

      addCollider(h.x, h.z, h.w, h.d, 'mahalla');
    });

    // 8. Interactive Zones: Gas Stations, GM Dealerships, Tuning Garages
    function buildGasStation(gx, gz, name) {
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), asphaltMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(gx, 0.04, gz);
      worldGroup.add(pad);

      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(24, 1.2, 14),
        new THREE.MeshStandardMaterial({ color: 0x10141c, metalness: 0.6, roughness: 0.3 })
      );
      canopy.position.set(gx, 6.2, gz);
      canopy.castShadow = true;
      worldGroup.add(canopy);

      const signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 4),
        new THREE.MeshBasicMaterial({ map: Tex.createSignTexture('UZNEFTEGAZ', 'AI-95 • AI-92 • PRO-DIESEL', '#0b2239', '#f5d061') })
      );
      signBoard.position.set(gx, 6.4, gz + 7.1);
      worldGroup.add(signBoard);

      // Pillars & Fuel Pumps
      [-9, 9].forEach((ox) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6.0, 0.8), concreteMat);
        col.position.set(gx + ox, 3.0, gz);
        worldGroup.add(col);
        addCollider(gx + ox, gz, 1.2, 1.2, 'pillar');
      });
      [-4, 4].forEach((ox) => {
        const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.9), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.3 }));
        pump.position.set(gx + ox, 1.0, gz);
        worldGroup.add(pump);
        addCollider(gx + ox, gz, 1.3, 1.1, 'pump');
      });

      zones.push({ x: gx, z: gz, radius: 13, type: 'fuel', name });
    }

    buildGasStation(16, 168, 'Uzneftegaz Tashkent');
    buildGasStation(-180, -160, 'Uzneftegaz Ring West');

    // GM Uzbekistan Car Dealership (x: -190, z: 42)
    function buildDealership(dx, dz) {
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(34, 11, 22),
        new THREE.MeshStandardMaterial({ map: Tex.createGlassBuildingTexture('#1c3352'), metalness: 0.7, roughness: 0.2 })
      );
      building.position.set(dx, 5.5, dz + 18);
      building.castShadow = true;
      worldGroup.add(building);
      addCollider(dx, dz + 18, 34, 22, 'dealership');

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 5),
        new THREE.MeshBasicMaterial({ map: Tex.createSignTexture('GM UZBEKISTAN', 'OFFICIAL SHOWROOM • 32 MODELS', '#0b0c10', '#d4af37') })
      );
      sign.position.set(dx, 9.5, dz + 6.9);
      worldGroup.add(sign);

      const pad = new THREE.Mesh(new THREE.CylinderGeometry(8, 8.5, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.25 }));
      pad.position.set(dx, 0.1, dz);
      worldGroup.add(pad);

      zones.push({ x: dx, z: dz, radius: 11, type: 'dealership', name: 'GM Uzbekistan Dealership' });
    }
    buildDealership(-190, 42);

    // Uz-Tuning Pro Workshop (x: 158, z: -102)
    function buildTuningGarage(tx, tz) {
      const shop = new THREE.Mesh(
        new THREE.BoxGeometry(28, 9, 20),
        new THREE.MeshStandardMaterial({ color: 0x1a1e28, metalness: 0.5, roughness: 0.4 })
      );
      shop.position.set(tx, 4.5, tz - 16);
      shop.castShadow = true;
      worldGroup.add(shop);
      addCollider(tx, tz - 16, 28, 20, 'tuning');

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(22, 4.8),
        new THREE.MeshBasicMaterial({ map: Tex.createSignTexture('UZ-TUNING PRO', 'STAGE 3 TURBO • PAINT • RIMS', '#101218', '#f5d061') })
      );
      sign.position.set(tx, 7.6, tz - 5.9);
      worldGroup.add(sign);

      const bay = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), asphaltMat);
      bay.rotation.x = -Math.PI / 2;
      bay.position.set(tx, 0.05, tz);
      worldGroup.add(bay);

      zones.push({ x: tx, z: tz, radius: 10, type: 'tuning', name: 'Uz-Tuning Pro Garage' });
    }
    buildTuningGarage(158, -102);

    // 9. Poplar & Plane Trees + Streetlights (Lightweight grouped props)
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2c5e34, roughness: 0.85 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x262a34, metalness: 0.7, roughness: 0.3 });
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });

    function addTree(x, z) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 3.4, 6), trunkMat);
      trunk.position.set(x, 1.7, z);
      worldGroup.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.2, 7), leafMat);
      crown.position.set(x, 6.0, z);
      worldGroup.add(crown);
      addCollider(x, z, 1.1, 1.1, 'tree');
    }

    function addStreetLight(x, z, rotY = 0) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 7.5, 6), poleMat);
      pole.position.set(x, 3.75, z);
      worldGroup.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.2), poleMat);
      arm.position.set(x + Math.sin(rotY) * 1.0, 7.4, z + Math.cos(rotY) * 1.0);
      arm.rotation.y = rotY;
      worldGroup.add(arm);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.35), lampBulbMat);
      bulb.position.set(x + Math.sin(rotY) * 1.9, 7.3, z + Math.cos(rotY) * 1.9);
      worldGroup.add(bulb);
      streetLights.push(bulb);
    }

    // Place trees & streetlights along major Tashkent avenues
    for (let pos = -210; pos <= 210; pos += 42) {
      if (Math.abs(pos) < 20 || Math.abs(pos - 120) < 18 || Math.abs(pos + 120) < 18) continue;
      addTree(pos, 10);
      addTree(pos, -10);
      addTree(10, pos);
      addTree(-10, pos);
      addStreetLight(pos, 8.5, Math.PI);
      addStreetLight(pos, -8.5, 0);
    }

    // 10. Waypoint Road Graph for AI Traffic (Looping city grid nodes)
    const trafficLoops = [
      // Inner Tashkent Boulevard Loop (±120)
      [
        { x: -116, z: -116 }, { x: 116, z: -116 },
        { x: 116, z: 116 }, { x: -116, z: 116 }
      ],
      // Outer Uzbekistan Ring Highway (±235)
      [
        { x: -235, z: -235 }, { x: 235, z: -235 },
        { x: 235, z: 235 }, { x: -235, z: 235 }
      ],
      // Central Avenue Cross-Loop
      [
        { x: 4, z: -235 }, { x: 4, z: 235 },
        { x: -116, z: 235 }, { x: -116, z: -235 }
      ]
    ];

    function getDistrictName(x, z) {
      if (Math.abs(x) > 205 || Math.abs(z) > 205) return 'UZBEKISTAN RING HIGHWAY';
      if (z > 165 && z < 225) return 'ANHOR CANAL & BRIDGE';
      if (x > 130 && z > 15 && z < 185) return 'ANDIJAN MAHALLA';
      if (x < -140 && z > 0 && z < 95) return 'GM DEALERSHIP DISTRICT';
      if (x > 115 && z < -60) return 'UZ-TUNING QUARTER';
      if (x < -30 && z < -45 && z > -140) return 'CHORSU PLAZA';
      return 'TASHKENT CENTER';
    }

    return {
      worldGroup,
      colliders,
      zones,
      trafficLoops,
      streetLights,
      getGroundHeight: getBridgeElevation,
      getDistrictName
    };
  }

  window.GMSim.WorldBuilder = {
    buildWorld
  };
})();
