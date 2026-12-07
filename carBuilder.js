/**
 * GM CAR PARKING SIMULATOR — Detailed 3D Procedural Vehicle Builder
 * Builds all 32 Chevrolet/GM vehicles with interiors, openable doors,
 * working lights, suspension, 5 rim styles, spoilers, window tint, & UZ plates.
 */
window.GMSim = window.GMSim || {};

(() => {
  'use strict';

  function buildWheelMesh(radius, width, rimStyle) {
    const wheel = new THREE.Group();

    // Tire carcass
    const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.85, metalness: 0.08 });
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    wheel.add(tire);

    // Sidewall ring
    const rimR = radius * 0.66;
    const rimGeo = new THREE.CylinderGeometry(rimR, rimR, width * 0.88, 20);
    rimGeo.rotateZ(Math.PI / 2);
    const rimColor = rimStyle === 3 ? 0xd4af37 : (rimStyle === 4 ? 0x22262e : 0xcad2de);
    const rimMat = new THREE.MeshStandardMaterial({
      color: rimColor,
      metalness: 0.86,
      roughness: rimStyle === 4 ? 0.55 : 0.22
    });
    const barrel = new THREE.Mesh(rimGeo, new THREE.MeshStandardMaterial({ color: 0x1d2028, metalness: 0.7, roughness: 0.35 }));
    wheel.add(barrel);

    // Brake disc & caliper (visible inside rim)
    const discGeo = new THREE.CylinderGeometry(rimR * 0.74, rimR * 0.74, 0.03, 18);
    discGeo.rotateZ(Math.PI / 2);
    const disc = new THREE.Mesh(discGeo, new THREE.MeshStandardMaterial({ color: 0x8b93a0, metalness: 0.85, roughness: 0.3 }));
    wheel.add(disc);

    // Spokes according to rimStyle (0: Stock, 1: 5-Spoke, 2: Mesh, 3: Gold Forged, 4: Off-Road)
    const spokeCount = rimStyle === 2 ? 10 : (rimStyle === 4 ? 6 : 5);
    const spokeW = rimStyle === 2 ? 0.025 : (rimStyle === 4 ? 0.055 : 0.038);
    const spokeGeo = new THREE.BoxGeometry(0.03, rimR * 1.78, spokeW);
    for (let i = 0; i < spokeCount; i++) {
      const sp = new THREE.Mesh(spokeGeo, rimMat);
      sp.rotation.x = (i / spokeCount) * Math.PI;
      sp.position.x = width * 0.43;
      wheel.add(sp);
      const spIn = sp.clone();
      spIn.position.x = -width * 0.43;
      wheel.add(spIn);
    }

    // Center hub + gold bowtie cap
    const capGeo = new THREE.CylinderGeometry(rimR * 0.24, rimR * 0.24, width * 0.94, 14);
    capGeo.rotateZ(Math.PI / 2);
    const cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.9, roughness: 0.2 }));
    wheel.add(cap);

    // Outer lip ring
    const lipGeo = new THREE.TorusGeometry(rimR * 0.96, 0.022, 8, 22);
    lipGeo.rotateY(Math.PI / 2);
    const lipL = new THREE.Mesh(lipGeo, rimMat);
    lipL.position.x = width * 0.44;
    wheel.add(lipL);
    const lipR = lipL.clone();
    lipR.position.x = -width * 0.44;
    wheel.add(lipR);

    return wheel;
  }

  function buildCar(carSpec, custom = {}, options = {}) {
    const isLight = Boolean(options.lightweight); // lightweight mode for AI traffic
    const dims = carSpec.dims;
    const arch = carSpec.archetype;
    const style = carSpec.style;

    const root = new THREE.Group();
    const chassis = new THREE.Group(); // Suspends & tilts independently of wheel height
    root.add(chassis);

    const paintColor = custom.color || carSpec.defaultColor;
    const paintMeta = (window.GMSim.Catalog.PAINT_PALETTE.find((p) => p.hex.toLowerCase() === paintColor.toLowerCase())) || {
      metal: 0.72,
      rough: 0.22
    };

    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(paintColor),
      metalness: paintMeta.metal,
      roughness: paintMeta.rough
    });

    const trimMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.55, metalness: 0.35 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe3e8ef, roughness: 0.16, metalness: 0.92 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.22, metalness: 0.9 });

    const tintLevels = [0.34, 0.55, 0.78, 0.93];
    const tintIdx = custom.tint ?? 1;
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0b1018,
      metalness: 0.25,
      roughness: 0.08,
      transparent: true,
      opacity: tintLevels[tintIdx] || 0.55
    });

    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xeaf4ff,
      emissive: 0xffffff,
      emissiveIntensity: 0.3,
      roughness: 0.15
    });
    const brakeMat = new THREE.MeshStandardMaterial({
      color: 0xaa1118,
      emissive: 0xff1118,
      emissiveIntensity: 0.25,
      roughness: 0.2
    });
    const reverseMat = new THREE.MeshStandardMaterial({
      color: 0xd9e2ec,
      emissive: 0xffffff,
      emissiveIntensity: 0.0,
      roughness: 0.2
    });
    const blinkerMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xff9900,
      emissiveIntensity: 0.0,
      roughness: 0.2
    });

    const W = dims.w;
    const L = dims.l;
    const H = dims.h;
    const GC = dims.gc;
    const WR = dims.wr;

    // Proportions per archetype
    const bodyBaseY = GC;
    const lowerH = (arch === 'supercar') ? 0.42 : (arch === 'muscle' ? 0.50 : (arch === 'suv_full' || arch === 'pickup' ? 0.68 : (arch === 'microvan' ? 0.66 : 0.54)));
    const cabinH = Math.max(0.42, H - GC - lowerH);

    // 1. Lower Chassis Tub (recessed slightly so doors sit flush)
    const tubGeo = new THREE.BoxGeometry(W * 0.96, lowerH, L * 0.96);
    const tub = new THREE.Mesh(tubGeo, bodyMat);
    tub.position.y = bodyBaseY + lowerH * 0.5;
    tub.castShadow = true;
    tub.receiveShadow = true;
    chassis.add(tub);

    // Side skirts & wheel-arch flares
    const skirtGeo = new THREE.BoxGeometry(W * 1.01, 0.11, L * 0.88);
    const skirt = new THREE.Mesh(skirtGeo, trimMat);
    skirt.position.y = bodyBaseY + 0.06;
    chassis.add(skirt);

    // Front & Rear Bumpers
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(W * 0.99, lowerH * 0.48, 0.22), bodyMat);
    frontBumper.position.set(0, bodyBaseY + lowerH * 0.26, L * 0.48);
    frontBumper.castShadow = true;
    chassis.add(frontBumper);

    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(W * 0.99, lowerH * 0.46, 0.22), bodyMat);
    rearBumper.position.set(0, bodyBaseY + lowerH * 0.25, -L * 0.48);
    rearBumper.castShadow = true;
    chassis.add(rearBumper);

    // Front Lower Splitter / Skid plate
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(W * 0.95, 0.06, 0.24), trimMat);
    splitter.position.set(0, bodyBaseY + 0.03, L * 0.49);
    chassis.add(splitter);

    // 2. Hood Sculpture
    let hoodLen = L * 0.29;
    let cabinLen = L * 0.46;
    let cabinZ = -L * 0.04;
    if (arch === 'microvan' || arch === 'minitruck') {
      hoodLen = L * 0.09;
      cabinLen = arch === 'minitruck' ? L * 0.36 : L * 0.84;
      cabinZ = arch === 'minitruck' ? L * 0.22 : -L * 0.02;
    } else if (arch === 'pickup') {
      hoodLen = L * 0.26;
      cabinLen = L * 0.34;
      cabinZ = L * 0.05;
    } else if (arch === 'suv_full' || arch === 'crossover') {
      hoodLen = L * 0.25;
      cabinLen = L * 0.62;
      cabinZ = -L * 0.12;
    } else if (arch === 'hatch_micro') {
      hoodLen = L * 0.22;
      cabinLen = L * 0.60;
      cabinZ = -L * 0.10;
    } else if (arch === 'supercar') {
      hoodLen = L * 0.33;
      cabinLen = L * 0.38;
      cabinZ = L * 0.02;
    }

    const hood = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.10, hoodLen), bodyMat);
    hood.position.set(0, bodyBaseY + lowerH + 0.02, L * 0.47 - hoodLen * 0.5);
    hood.rotation.x = arch === 'supercar' ? 0.10 : 0.05;
    hood.castShadow = true;
    chassis.add(hood);

    if (arch === 'muscle') {
      const cowl = new THREE.Mesh(new THREE.BoxGeometry(W * 0.46, 0.07, hoodLen * 0.72), bodyMat);
      cowl.position.set(0, bodyBaseY + lowerH + 0.08, L * 0.45 - hoodLen * 0.5);
      cowl.rotation.x = 0.05;
      chassis.add(cowl);
    }

    // 3. Cabin Greenhouse (pillars, roof, windshield, rear glass)
    const roofW = W * (arch === 'microvan' ? 0.88 : 0.80);
    const roofLen = cabinLen * (arch === 'suv_full' || arch === 'microvan' ? 0.88 : 0.72);
    const roofY = bodyBaseY + lowerH + cabinH;

    const roof = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.08, roofLen), bodyMat);
    roof.position.set(0, roofY, cabinZ - (arch === 'supercar' ? 0.05 : 0.04));
    roof.castShadow = true;
    chassis.add(roof);

    // Glass Greenhouse block (tapered look via angled windshield & rear window)
    const cabinGlass = new THREE.Mesh(
      new THREE.BoxGeometry(W * 0.84, cabinH * 0.88, cabinLen * 0.86),
      glassMat
    );
    cabinGlass.position.set(0, bodyBaseY + lowerH + cabinH * 0.45, cabinZ);
    chassis.add(cabinGlass);

    // Front Windshield slanted frame + glass
    const wsAng = arch === 'microvan' ? 0.30 : (arch === 'supercar' ? 0.95 : 0.68);
    const wsLen = cabinH / Math.cos(wsAng);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, wsLen * 0.96, 0.04), glassMat);
    windshield.position.set(0, bodyBaseY + lowerH + cabinH * 0.48, cabinZ + cabinLen * 0.42);
    windshield.rotation.x = -wsAng;
    chassis.add(windshield);

    // A/B/C Pillars for realistic silhouette
    const pillarMat = trimMat;
    [-1, 1].forEach((side) => {
      const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, wsLen, 0.06), pillarMat);
      aPillar.position.set(side * (W * 0.41), bodyBaseY + lowerH + cabinH * 0.48, cabinZ + cabinLen * 0.42);
      aPillar.rotation.x = -wsAng;
      aPillar.rotation.z = side * 0.14;
      chassis.add(aPillar);

      const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, cabinH * 1.05, 0.14), bodyMat);
      cPillar.position.set(side * (W * 0.41), bodyBaseY + lowerH + cabinH * 0.46, cabinZ - cabinLen * 0.42);
      cPillar.rotation.x = arch === 'suv_full' || arch === 'microvan' ? 0.14 : 0.55;
      cPillar.rotation.z = side * 0.14;
      chassis.add(cPillar);
    });

    // Pickup / Labo Cargo Bed walls
    if (style.bed) {
      const bedLen = L * (arch === 'minitruck' ? 0.54 : 0.36);
      const bedZ = -L * 0.47 + bedLen * 0.5;
      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.06, bedLen), trimMat);
      bedFloor.position.set(0, bodyBaseY + lowerH * 0.65, bedZ);
      chassis.add(bedFloor);
      [-1, 1].forEach((side) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.07, lowerH * 0.45, bedLen), bodyMat);
        wall.position.set(side * (W * 0.46), bodyBaseY + lowerH * 0.88, bedZ);
        wall.castShadow = true;
        chassis.add(wall);
      });
      const tailgate = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, lowerH * 0.45, 0.07), bodyMat);
      tailgate.position.set(0, bodyBaseY + lowerH * 0.88, -L * 0.47);
      chassis.add(tailgate);
    }

    // Roof Rack for SUVs & Crossovers
    if (style.roofRack) {
      [-1, 1].forEach((side) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, roofLen * 0.85), chromeMat);
        rail.position.set(side * (roofW * 0.42), roofY + 0.06, cabinZ - 0.04);
        chassis.add(rail);
      });
    }

    // 4. Openable Front Doors (Left & Right Hinged at A-Pillar)
    const doorLen = Math.min(1.12, L * 0.25);
    const doorH = lowerH * 0.82;
    const doorHingeZ = cabinZ + cabinLen * 0.34;
    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(W * 0.48, bodyBaseY + lowerH * 0.52, doorHingeZ);
    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(-W * 0.48, bodyBaseY + lowerH * 0.52, doorHingeZ);

    [
      { pivot: leftDoorPivot, side: 1 },
      { pivot: rightDoorPivot, side: -1 }
    ].forEach(({ pivot, side }) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.07, doorH, doorLen), bodyMat);
      panel.position.set(0, 0, -doorLen * 0.5);
      panel.castShadow = true;
      pivot.add(panel);

      // Door handle
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.14), chromeMat);
      handle.position.set(side * 0.04, doorH * 0.22, -doorLen * 0.78);
      pivot.add(handle);

      // Side mirror
      const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.06), trimMat);
      mirrorArm.position.set(side * 0.08, doorH * 0.48, -0.14);
      pivot.add(mirrorArm);
      const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.10), bodyMat);
      mirrorCap.position.set(side * 0.15, doorH * 0.50, -0.16);
      pivot.add(mirrorCap);

      chassis.add(pivot);
    });

    // 5. Front Grille, Chevrolet Bowtie Emblem, Headlights, Taillights & Exhaust
    const frontZ = L * 0.485;
    const grilleW = W * (style.grille === 'wide_chrome' || style.grille === 'luxury_chrome' ? 0.62 : 0.48);
    const grilleMat = (style.grille.includes('chrome')) ? chromeMat : trimMat;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(grilleW, lowerH * 0.36, 0.06), grilleMat);
    grille.position.set(0, bodyBaseY + lowerH * 0.55, frontZ);
    chassis.add(grille);

    const innerGrille = new THREE.Mesh(new THREE.BoxGeometry(grilleW * 0.90, lowerH * 0.28, 0.07), trimMat);
    innerGrille.position.set(0, bodyBaseY + lowerH * 0.55, frontZ + 0.005);
    chassis.add(innerGrille);

    // Chevrolet Golden Bowtie Emblem on Front & Rear
    const bowtieFront = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.03), goldMat);
    bowtieFront.position.set(0, bodyBaseY + lowerH * 0.58, frontZ + 0.035);
    chassis.add(bowtieFront);
    const bowtieCore = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.032), goldMat);
    bowtieCore.position.copy(bowtieFront.position);
    chassis.add(bowtieCore);

    const bowtieRear = bowtieFront.clone();
    bowtieRear.position.set(0, bodyBaseY + lowerH * 0.68, -L * 0.485);
    chassis.add(bowtieRear);

    // Headlights (Left & Right) + Blinkers
    const hlW = style.lights === 'round_pod' ? 0.16 : 0.26;
    const hlH = style.lights === 'blade_led' ? 0.07 : 0.12;
    [-1, 1].forEach((side) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(hlW, hlH, 0.08), headlightMat);
      hl.position.set(side * (W * 0.35), bodyBaseY + lowerH * 0.62, frontZ - 0.01);
      chassis.add(hl);

      const blinkF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.07), blinkerMat);
      blinkF.position.set(side * (W * 0.44), bodyBaseY + lowerH * 0.60, frontZ - 0.03);
      chassis.add(blinkF);

      // Taillight & Brake Light
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.10, 0.08), brakeMat);
      tl.position.set(side * (W * 0.34), bodyBaseY + lowerH * 0.66, -L * 0.48);
      chassis.add(tl);

      // Reverse Light
      const rl = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 0.08), reverseMat);
      rl.position.set(side * (W * 0.22), bodyBaseY + lowerH * 0.58, -L * 0.482);
      chassis.add(rl);

      // Rear Blinker
      const blinkR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.08), blinkerMat);
      blinkR.position.set(side * (W * 0.44), bodyBaseY + lowerH * 0.66, -L * 0.478);
      chassis.add(blinkR);

      // Exhaust tips
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 10), chromeMat);
      ex.rotation.x = Math.PI / 2;
      ex.position.set(side * (W * 0.28), bodyBaseY + 0.08, -L * 0.49);
      chassis.add(ex);
    });

    // 6. Uzbekistan License Plates (Front & Rear)
    let plateTex = window.GMSim.Textures.createPlateTexture(custom.plateRegion || '01', custom.plateNumber || 'A 777 AA');
    const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35, metalness: 0.2 });
    const plateGeo = new THREE.PlaneGeometry(0.48, 0.12);
    const frontPlate = new THREE.Mesh(plateGeo, plateMat);
    frontPlate.position.set(0, bodyBaseY + lowerH * 0.26, L * 0.50 + 0.095);
    chassis.add(frontPlate);

    const rearPlate = new THREE.Mesh(plateGeo, plateMat);
    rearPlate.position.set(0, bodyBaseY + lowerH * 0.32, -L * 0.50 - 0.095);
    rearPlate.rotation.y = Math.PI;
    chassis.add(rearPlate);

    // 7. Rear Spoiler Group (0: None, 1: Lip, 2: Sport Wing, 3: GT Carbon)
    const spoilerGroup = new THREE.Group();
    const spoilerY = bodyBaseY + lowerH + (arch === 'suv_full' || arch === 'crossover' || arch === 'hatch_micro' ? cabinH : 0.06);
    const spoilerZ = -L * 0.45;
    chassis.add(spoilerGroup);

    function applySpoiler(level) {
      while (spoilerGroup.children.length) spoilerGroup.remove(spoilerGroup.children[0]);
      if (!level || level === 0) return;
      const carbonMat = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.3, metalness: 0.5 });
      if (level === 1) {
        const lip = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 0.04, 0.12), bodyMat);
        lip.position.set(0, spoilerY, spoilerZ);
        spoilerGroup.add(lip);
      } else {
        const height = level === 3 ? 0.22 : 0.13;
        const wingW = level === 3 ? W * 0.94 : W * 0.84;
        const wingMat = level === 3 ? carbonMat : bodyMat;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.045, 0.22), wingMat);
        blade.position.set(0, spoilerY + height, spoilerZ);
        blade.rotation.x = 0.08;
        spoilerGroup.add(blade);
        [-1, 1].forEach((s) => {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, height, 0.14), carbonMat);
          strut.position.set(s * (wingW * 0.28), spoilerY + height * 0.5, spoilerZ);
          spoilerGroup.add(strut);
          const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.26), wingMat);
          endplate.position.set(s * (wingW * 0.5), spoilerY + height, spoilerZ);
          spoilerGroup.add(endplate);
        });
      }
    }
    applySpoiler(custom.spoiler || 0);

    // 8. Detailed Interior Dashboard & Rotating Steering Wheel (for Player & Garage)
    let steeringWheelPivot = null;
    const cockpitAnchor = new THREE.Object3D();
    cockpitAnchor.position.set(W * 0.21, bodyBaseY + lowerH + cabinH * 0.50, cabinZ + 0.02);
    chassis.add(cockpitAnchor);

    if (!isLight) {
      const dashMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.7, metalness: 0.1 });
      const dash = new THREE.Mesh(new THREE.BoxGeometry(W * 0.80, 0.22, 0.34), dashMat);
      dash.position.set(0, bodyBaseY + lowerH * 0.90, cabinZ + cabinLen * 0.24);
      chassis.add(dash);

      // Glowing Gauge Cluster
      const gaugeScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.36, 0.13),
        new THREE.MeshBasicMaterial({ map: window.GMSim.Textures.createDashboardTexture() })
      );
      gaugeScreen.position.set(W * 0.21, bodyBaseY + lowerH * 0.98, cabinZ + cabinLen * 0.06);
      gaugeScreen.rotation.y = Math.PI;
      chassis.add(gaugeScreen);

      // Infotainment Center Screen
      const infoScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.22, 0.13),
        new THREE.MeshBasicMaterial({ color: 0x1e3a5f })
      );
      infoScreen.position.set(0, bodyBaseY + lowerH * 0.98, cabinZ + cabinLen * 0.06);
      infoScreen.rotation.y = Math.PI;
      chassis.add(infoScreen);

      // Seats (Driver & Passenger)
      [-1, 1].forEach((s) => {
        const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.44), dashMat);
        seatBase.position.set(s * (W * 0.21), bodyBaseY + lowerH * 0.45, cabinZ - 0.12);
        chassis.add(seatBase);
        const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.56, 0.11), dashMat);
        seatBack.position.set(s * (W * 0.21), bodyBaseY + lowerH * 0.76, cabinZ - 0.32);
        seatBack.rotation.x = -0.18;
        chassis.add(seatBack);
      });

      // Steering Wheel Pivot
      steeringWheelPivot = new THREE.Group();
      steeringWheelPivot.position.set(W * 0.21, bodyBaseY + lowerH * 0.98, cabinZ + cabinLen * 0.14);
      steeringWheelPivot.rotation.x = -0.32;
      const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 22), dashMat);
      steeringWheelPivot.add(wheelRim);
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.02), goldMat);
      steeringWheelPivot.add(spoke);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), dashMat);
      hub.rotation.x = Math.PI / 2;
      steeringWheelPivot.add(hub);
      chassis.add(steeringWheelPivot);
    }

    // 9. 4 Suspension Wheels (Front Left, Front Right, Rear Left, Rear Right)
    const wheelWidth = Math.max(0.18, WR * 0.62);
    const halfTrack = W * 0.47;
    const halfWB = dims.wb * 0.5;
    const wheelPivots = [];
    const wheelSpins = [];
    const wheelPositions = [
      { x: halfTrack, z: halfWB, front: true },
      { x: -halfTrack, z: halfWB, front: true },
      { x: halfTrack, z: -halfWB, front: false },
      { x: -halfTrack, z: -halfWB, front: false }
    ];

    const rimStyle = custom.rim ?? 0;
    wheelPositions.forEach((wp) => {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wp.x, WR, wp.z);
      const spinMesh = buildWheelMesh(WR, wheelWidth, rimStyle);
      steerPivot.add(spinMesh);
      root.add(steerPivot);
      wheelPivots.push(steerPivot);
      wheelSpins.push(spinMesh);

      // Visual suspension strut inside wheel well
      if (!isLight) {
        const strut = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 0.38, 8),
          goldMat
        );
        strut.position.set(wp.x * 0.85, WR + 0.18, wp.z);
        chassis.add(strut);
      }
    });

    // 10. Optional Real SpotLights for Player Car Headlights
    let headlightSpot = null;
    if (!isLight) {
      headlightSpot = new THREE.SpotLight(0xfff6e0, 0, 75, Math.PI / 5, 0.45, 1.4);
      headlightSpot.position.set(0, bodyBaseY + lowerH * 0.65, L * 0.48);
      const target = new THREE.Object3D();
      target.position.set(0, 0.1, L * 0.5 + 22);
      chassis.add(target);
      headlightSpot.target = target;
      chassis.add(headlightSpot);
    }

    // State & API for Physics / Garage
    const state = {
      lightsOn: false,
      hazardsOn: false,
      doorsOpen: false,
      doorAngle: 0,
      suspRideOffset: 0
    };

    function applySuspensionPreset(presetIdx) {
      const offsets = [0, -0.025, -0.045, 0.045];
      state.suspRideOffset = offsets[presetIdx] || 0;
      chassis.position.y = state.suspRideOffset;
    }
    applySuspensionPreset(custom.suspension || 0);

    function setBodyColor(hex) {
      const meta = window.GMSim.Catalog.PAINT_PALETTE.find((p) => p.hex.toLowerCase() === hex.toLowerCase());
      bodyMat.color.set(hex);
      bodyMat.metalness = meta ? meta.metal : 0.75;
      bodyMat.roughness = meta ? meta.rough : 0.22;
    }

    function setWindowTint(idx) {
      glassMat.opacity = tintLevels[idx] ?? 0.55;
    }

    function setLicensePlate(region, number) {
      plateTex = window.GMSim.Textures.createPlateTexture(region, number);
      plateMat.map = plateTex;
      plateMat.needsUpdate = true;
    }

    function setRimStyle(newRim) {
      wheelPivots.forEach((pivot, i) => {
        pivot.remove(wheelSpins[i]);
        const newWheel = buildWheelMesh(WR, wheelWidth, newRim);
        pivot.add(newWheel);
        wheelSpins[i] = newWheel;
      });
    }

    function updateVisuals(dt, params = {}) {
      const {
        steerAngle = 0,
        wheelSpinDelta = 0,
        braking = false,
        reversing = false,
        pitch = 0,
        roll = 0,
        bounce = 0,
        lightsOn = state.lightsOn,
        hazardsOn = state.hazardsOn,
        timeSec = 0
      } = params;

      // Wheel steering & rolling
      wheelPivots[0].rotation.y = steerAngle;
      wheelPivots[1].rotation.y = steerAngle;
      wheelSpins.forEach((w) => {
        w.rotation.x += wheelSpinDelta;
      });

      if (steeringWheelPivot) {
        steeringWheelPivot.rotation.z = -steerAngle * 2.4;
      }

      // Suspension pitch/roll/ride height
      chassis.position.y = state.suspRideOffset + bounce;
      chassis.rotation.x = pitch;
      chassis.rotation.z = roll;

      // Doors smooth animation
      const targetDoor = state.doorsOpen ? 1.05 : 0;
      state.doorAngle += (targetDoor - state.doorAngle) * Math.min(1, dt * 8);
      leftDoorPivot.rotation.y = -state.doorAngle;
      rightDoorPivot.rotation.y = state.doorAngle;

      // Lights
      state.lightsOn = lightsOn;
      state.hazardsOn = hazardsOn;
      headlightMat.emissiveIntensity = lightsOn ? 2.4 : 0.25;
      if (headlightSpot) headlightSpot.intensity = lightsOn ? 2.8 : 0;

      brakeMat.emissiveIntensity = braking ? 2.6 : (lightsOn ? 0.75 : 0.2);
      reverseMat.emissiveIntensity = reversing ? 2.2 : 0.0;

      const blinkPulse = hazardsOn && Math.sin(timeSec * 9) > 0;
      blinkerMat.emissiveIntensity = blinkPulse ? 2.5 : 0.0;
    }

    return {
      root,
      chassis,
      cockpitAnchor,
      carSpec,
      state,
      setBodyColor,
      setWindowTint,
      setLicensePlate,
      setRimStyle,
      applySpoiler,
      applySuspensionPreset,
      updateVisuals
    };
  }

  window.GMSim.CarBuilder = {
    buildCar
  };
})();
