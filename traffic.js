/**
 * GM CAR PARKING SIMULATOR — Traffic AI & City Racing Rival System
 */
window.GMSim = window.GMSim || {};

(() => {
  'use strict';

  class TrafficManager {
    constructor(scene, world) {
      this.scene = scene;
      this.world = world;
      this.agents = [];
      this.rivals = [];
      this.trafficGroup = new THREE.Group();
      this.scene.add(this.trafficGroup);
    }

    spawnTraffic(count = 10) {
      this.clearTraffic();
      if (count <= 0) return;

      const popularIds = ['cobalt', 'damas', 'nexia3', 'gentra', 'malibu2', 'tracker', 'onix', 'spark', 'labo', 'lacetti'];
      const colors = ['#e9edf2', '#a9b3c1', '#14171f', '#1b355c', '#dcd2be', '#4f5866'];
      const loops = this.world.trafficLoops;

      for (let i = 0; i < count; i++) {
        const carId = popularIds[i % popularIds.length];
        const carSpec = window.GMSim.Catalog.getCarById(carId);
        const color = colors[Math.floor(Math.random() * colors.length)];
        const model = window.GMSim.CarBuilder.buildCar(
          carSpec,
          { color, plateRegion: Math.random() > 0.35 ? '01' : '60', plateNumber: `T ${100 + i * 37} AA` },
          { lightweight: true }
        );

        const loop = loops[i % loops.length];
        const wpIdx = i % loop.length;
        const nextIdx = (wpIdx + 1) % loop.length;
        const pA = loop[wpIdx];
        const pB = loop[nextIdx];
        const t = ((i * 0.27) % 0.8) + 0.1;

        const x = pA.x + (pB.x - pA.x) * t;
        const z = pA.z + (pB.z - pA.z) * t;
        const rot = Math.atan2(pB.x - pA.x, pB.z - pA.z);

        model.root.position.set(x, 0, z);
        model.root.rotation.y = rot;
        this.trafficGroup.add(model.root);

        this.agents.push({
          model,
          loop,
          targetIdx: nextIdx,
          x,
          z,
          rot,
          speed: 0,
          maxSpeed: 10 + Math.random() * 5, // m/s (~36-54 km/h)
          braking: false,
          radius: Math.max(carSpec.dims.w, carSpec.dims.l) * 0.45
        });
      }
    }

    clearTraffic() {
      this.agents.forEach((a) => this.trafficGroup.remove(a.model.root));
      this.agents = [];
    }

    spawnRivals(checkpoints) {
      this.clearRivals();
      const rivalIds = ['camaro', 'malibu_xl', 'blazer'];
      const rivalColors = ['#c89e3a', '#14171f', '#b81d2a'];
      const start = checkpoints[0];
      const next = checkpoints[1];
      const baseRot = Math.atan2(next.x - start.x, next.z - start.z);

      rivalIds.forEach((id, idx) => {
        const spec = window.GMSim.Catalog.getCarById(id);
        const model = window.GMSim.CarBuilder.buildCar(spec, { color: rivalColors[idx], spoiler: 2 }, { lightweight: true });
        const offsetLat = (idx - 1) * 3.4;
        const x = start.x + Math.cos(baseRot) * offsetLat;
        const z = start.z - Math.sin(baseRot) * offsetLat - 5 * (idx + 1);
        model.root.position.set(x, 0, z);
        model.root.rotation.y = baseRot;
        this.trafficGroup.add(model.root);

        this.rivals.push({
          name: spec.name,
          model,
          checkpoints,
          cpIdx: 1,
          lapsCompleted: 0,
          x,
          z,
          rot: baseRot,
          speed: 0,
          maxSpeed: 30 + (2 - idx) * 2.5,
          radius: 2.2
        });
      });
    }

    clearRivals() {
      this.rivals.forEach((r) => this.trafficGroup.remove(r.model.root));
      this.rivals = [];
    }

    update(dt, playerState, lightsOn, timeSec) {
      // Update regular AI traffic
      for (const a of this.agents) {
        const tgt = a.loop[a.targetIdx];
        const dx = tgt.x - a.x;
        const dz = tgt.z - a.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 8) {
          a.targetIdx = (a.targetIdx + 1) % a.loop.length;
        }

        const desiredRot = Math.atan2(dx, dz);
        let diff = desiredRot - a.rot;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.rot += Math.max(-2.2 * dt, Math.min(2.2 * dt, diff));

        // Obstacle check in front (player or other AI car)
        let blocked = false;
        const fx = Math.sin(a.rot);
        const fz = Math.cos(a.rot);

        if (playerState) {
          const pdx = playerState.x - a.x;
          const pdz = playerState.z - a.z;
          const pDist = Math.hypot(pdx, pdz);
          if (pDist < 13 && (pdx * fx + pdz * fz) > 2) blocked = true;
        }

        if (!blocked) {
          for (const other of this.agents) {
            if (other === a) continue;
            const odx = other.x - a.x;
            const odz = other.z - a.z;
            const oDist = Math.hypot(odx, odz);
            if (oDist < 11 && (odx * fx + odz * fz) > 2) {
              blocked = true;
              break;
            }
          }
        }

        a.braking = blocked;
        const targetSpeed = blocked ? 0 : a.maxSpeed;
        a.speed += (targetSpeed - a.speed) * Math.min(1, dt * (blocked ? 5 : 2));

        a.x += Math.sin(a.rot) * a.speed * dt;
        a.z += Math.cos(a.rot) * a.speed * dt;
        const y = this.world.getGroundHeight(a.x, a.z);

        a.model.root.position.set(a.x, y, a.z);
        a.model.root.rotation.y = a.rot;
        a.model.updateVisuals(dt, {
          steerAngle: Math.max(-0.4, Math.min(0.4, diff)),
          wheelSpinDelta: a.speed * dt * 2.8,
          braking: a.braking,
          lightsOn,
          timeSec
        });
      }

      // Update City Racing Rivals
      for (const r of this.rivals) {
        const tgt = r.checkpoints[r.cpIdx];
        const dx = tgt.x - r.x;
        const dz = tgt.z - r.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 14) {
          r.cpIdx++;
          if (r.cpIdx >= r.checkpoints.length) {
            r.cpIdx = 1;
            r.lapsCompleted++;
          }
        }
        const desiredRot = Math.atan2(dx, dz);
        let diff = desiredRot - r.rot;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        r.rot += Math.max(-3.0 * dt, Math.min(3.0 * dt, diff));

        const cornerSlow = Math.abs(diff) > 0.45 ? 0.62 : 1.0;
        r.speed += (r.maxSpeed * cornerSlow - r.speed) * Math.min(1, dt * 1.8);
        r.x += Math.sin(r.rot) * r.speed * dt;
        r.z += Math.cos(r.rot) * r.speed * dt;

        const y = this.world.getGroundHeight(r.x, r.z);
        r.model.root.position.set(r.x, y, r.z);
        r.model.root.rotation.y = r.rot;
        r.model.updateVisuals(dt, {
          steerAngle: Math.max(-0.45, Math.min(0.45, diff)),
          wheelSpinDelta: r.speed * dt * 2.8,
          braking: cornerSlow < 1.0,
          lightsOn,
          timeSec
        });
      }
    }

    getAllCollidableVehicles() {
      return [...this.agents, ...this.rivals];
    }
  }

  window.GMSim.TrafficManager = TrafficManager;
})();
