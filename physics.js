/**
 * GM CAR PARKING SIMULATOR — Realistic Vehicle Physics, Gearbox, Suspension & Collisions
 */
window.GMSim = window.GMSim || {};

(() => {
  'use strict';

  class VehiclePhysics {
    constructor(world) {
      this.world = world;
      this.carSpec = null;
      this.custom = null;

      // Kinematic & Dynamic State
      this.x = 0;
      this.y = 0;
      this.z = -40;
      this.rot = 0; // heading radians (0 = +Z)
      this.vx = 0;
      this.vz = 0;
      this.speedKmh = 0;
      this.forwardSpeed = 0;
      this.lateralSpeed = 0;
      this.steerAngle = 0;

      // Engine & Transmission
      this.transmission = 'auto'; // 'auto' | 'manual'
      this.autoMode = 'D'; // 'P' | 'R' | 'N' | 'D'
      this.gear = 1; // -1 = R, 0 = N, 1..6 = Forward
      this.rpm = 850;
      this.maxRpm = 7200;
      this.shiftCooldown = 0;

      // Suspension & Visuals
      this.pitch = 0;
      this.roll = 0;
      this.bounce = 0;
      this.wheelSpin = 0;

      // Fuel & Damage
      this.fuel = 100;
      this.health = 100;
      this.slipRatio = 0;
      this.isDrifting = false;
      this.isBraking = false;
      this.isReversing = false;
      this.lastCollisionIntensity = 0;
    }

    configure(carSpec, customConfig = {}) {
      this.carSpec = carSpec;
      this.custom = customConfig;
      const engStage = customConfig.engineStage || 0;
      const stageMult = [1.0, 1.2, 1.45, 1.75][engStage] || 1.0;

      this.effectiveHp = carSpec.hp * stageMult;
      this.maxSpeedMs = (carSpec.topSpeed * (1 + engStage * 0.08)) / 3.6;
      this.accelPower = (160 / Math.max(2.5, carSpec.accel)) * stageMult;
      this.handlingFactor = (carSpec.handling / 80) * (customConfig.suspension === 1 ? 1.08 : (customConfig.suspension === 2 ? 1.14 : 1.0));
      this.brakingPower = (carSpec.braking / 75) * 24;
      this.maxRpm = carSpec.engineType === 'v8_super' ? 8400 : (carSpec.engineType === 'ev_hybrid' ? 6000 : 7000);
    }

    resetPose(x, z, rot) {
      this.x = x;
      this.z = z;
      this.rot = rot;
      this.y = this.world.getGroundHeight(x, z);
      this.vx = 0;
      this.vz = 0;
      this.speedKmh = 0;
      this.forwardSpeed = 0;
      this.lateralSpeed = 0;
      this.steerAngle = 0;
      this.rpm = 850;
      this.gear = this.transmission === 'auto' ? 1 : 1;
      this.autoMode = 'D';
    }

    shiftUp() {
      if (this.transmission === 'auto') {
        const order = ['P', 'R', 'N', 'D'];
        const idx = order.indexOf(this.autoMode);
        if (idx < order.length - 1) {
          this.autoMode = order[idx + 1];
          if (this.autoMode === 'R') this.gear = -1;
          else if (this.autoMode === 'N' || this.autoMode === 'P') this.gear = 0;
          else this.gear = 1;
          return true;
        }
      } else {
        if (this.gear < 6) {
          this.gear++;
          return true;
        }
      }
      return false;
    }

    shiftDown() {
      if (this.transmission === 'auto') {
        const order = ['P', 'R', 'N', 'D'];
        const idx = order.indexOf(this.autoMode);
        if (idx > 0) {
          this.autoMode = order[idx - 1];
          if (this.autoMode === 'R') this.gear = -1;
          else if (this.autoMode === 'N' || this.autoMode === 'P') this.gear = 0;
          else this.gear = 1;
          return true;
        }
      } else {
        if (this.gear > -1) {
          this.gear--;
          return true;
        }
      }
      return false;
    }

    step(dt, input, trafficVehicles = [], driftModeBias = false) {
      if (!this.carSpec) return { shifted: false, impact: 0 };

      this.lastCollisionIntensity = 0;
      let shifted = false;

      // Extract forward and right vectors
      const fx = Math.sin(this.rot);
      const fz = Math.cos(this.rot);
      const rx = Math.cos(this.rot);
      const rz = -Math.sin(this.rot);

      let vFwd = this.vx * fx + this.vz * fz;
      let vLat = this.vx * rx + this.vz * rz;

      // Steering input smoothing (speed-sensitive)
      const maxSteer = 0.54;
      const steerSpeed = 3.6;
      const speedFactor = Math.max(0.38, 1 - Math.abs(vFwd) / 72);
      const targetSteer = input.steer * maxSteer * speedFactor;
      this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * steerSpeed * 2.2);

      // Transmission logic (Auto vs Manual)
      let throttle = input.throttle;
      let brake = input.brake;
      const handbrake = input.handbrake;

      if (this.transmission === 'auto') {
        // Smart CPM-style Auto PRND: pressing brake when stopped shifts to Reverse, pressing gas shifts to Drive
        if (this.autoMode === 'P' && throttle > 0.05) {
          this.autoMode = 'D';
          this.gear = 1;
          shifted = true;
        }
        if (this.autoMode === 'D') {
          if (brake > 0.1 && vFwd < 0.8) {
            this.autoMode = 'R';
            this.gear = -1;
            shifted = true;
          }
        } else if (this.autoMode === 'R') {
          if (throttle > 0.1 && vFwd > -0.8) {
            this.autoMode = 'D';
            this.gear = 1;
            shifted = true;
          } else {
            // In Auto R, Brake pedal acts as reverse throttle & Gas pedal brakes
            const revGas = brake;
            brake = throttle;
            throttle = revGas;
          }
        }

        // Automatic 6-speed upshift / downshift
        if (this.autoMode === 'D') {
          this.shiftCooldown = Math.max(0, this.shiftCooldown - dt);
          if (this.shiftCooldown <= 0) {
            const ratios = [0, 14, 24, 36, 50, 66, 95];
            if (this.gear < 6 && Math.abs(vFwd) > ratios[this.gear] && throttle > 0.2) {
              this.gear++;
              this.shiftCooldown = 0.45;
              shifted = true;
            } else if (this.gear > 1 && Math.abs(vFwd) < ratios[this.gear - 1] * 0.72) {
              this.gear--;
              this.shiftCooldown = 0.35;
              shifted = true;
            }
          }
        }
      }

      // Fuel & Damage effects
      const fuelFactor = this.fuel > 0.2 ? 1.0 : 0.18;
      const dmgFactor = 0.55 + (this.health / 100) * 0.45;

      // Longitudinal Forces
      const gearMultipliers = { '-1': 1.35, 0: 0, 1: 1.65, 2: 1.22, 3: 0.94, 4: 0.74, 5: 0.58, 6: 0.46 };
      const gearMult = gearMultipliers[this.gear] || 0;

      let driveForce = 0;
      if (this.gear === -1) {
        driveForce = -throttle * this.accelPower * 0.85 * fuelFactor * dmgFactor;
      } else if (this.gear > 0) {
        driveForce = throttle * this.accelPower * gearMult * fuelFactor * dmgFactor;
      }

      // RPM calculation
      const gearTopMs = { '-1': 14, 0: 10, 1: 15, 2: 26, 3: 39, 4: 54, 5: 72, 6: this.maxSpeedMs };
      const gTop = gearTopMs[this.gear] || 20;
      const wheelRpm = 900 + (Math.abs(vFwd) / gTop) * (this.maxRpm - 950);
      const revTarget = this.gear === 0 ? 900 + throttle * (this.maxRpm - 1200) : Math.min(this.maxRpm, wheelRpm + throttle * 650);
      this.rpm += (revTarget - this.rpm) * Math.min(1, dt * 10);

      // Braking & Drag
      this.isBraking = brake > 0.1 || handbrake;
      this.isReversing = this.gear === -1;

      if (brake > 0.05) {
        const brakeSign = vFwd >= 0 ? -1 : 1;
        if (Math.abs(vFwd) > 0.35) {
          driveForce += brakeSign * brake * this.brakingPower;
        } else {
          vFwd *= 0.82;
        }
      }

      if (handbrake) {
        vFwd *= Math.pow(0.28, dt);
      }

      // Apply drive acceleration & aerodynamic drag
      const aeroDrag = 0.0085 * vFwd * Math.abs(vFwd) + 0.25 * vFwd;
      vFwd += (driveForce - aeroDrag) * dt;

      // Enforce top speed & Park lock
      if (this.autoMode === 'P' && this.transmission === 'auto') {
        vFwd *= 0.7;
      }
      vFwd = Math.max(-16, Math.min(this.maxSpeedMs, vFwd));

      // Steering & Lateral Drift Dynamics
      const wb = this.carSpec.dims.wb || 2.6;
      const turnRate = (vFwd / wb) * Math.tan(this.steerAngle) * this.handlingFactor;
      this.rot += turnRate * dt;

      // Lateral grip (reduced during handbrake or drift mode)
      const baseGrip = driftModeBias ? 3.2 : (this.carSpec.drivetrain === 'RWD' ? 5.6 : 7.4);
      const lateralGrip = handbrake ? 1.8 : baseGrip * this.handlingFactor;
      vLat *= Math.exp(-lateralGrip * dt);

      // Fuel consumption
      if (throttle > 0.05 && this.fuel > 0) {
        this.fuel = Math.max(0, this.fuel - dt * (0.04 + (this.rpm / this.maxRpm) * 0.11));
      }

      // Reconstruct World Velocity
      const nfx = Math.sin(this.rot);
      const nfz = Math.cos(this.rot);
      const nrx = Math.cos(this.rot);
      const nrz = -Math.sin(this.rot);

      this.vx = nfx * vFwd + nrx * vLat;
      this.vz = nfz * vFwd + nrz * vLat;

      const prevX = this.x;
      const prevZ = this.z;
      this.x += this.vx * dt;
      this.z += this.vz * dt;

      // Map bounds clamp (-248..248 inside guardrails, or 290 max)
      if (Math.abs(this.x) > 249) {
        this.x = Math.sign(this.x) * 249;
        this.vx *= -0.35;
      }
      if (Math.abs(this.z) > 249) {
        this.z = Math.sign(this.z) * 249;
        this.vz *= -0.35;
      }

      // Collision detection against World AABBs
      const carRadius = Math.max(this.carSpec.dims.w, this.carSpec.dims.l) * 0.42;
      for (const box of this.world.colliders) {
        const closestX = Math.max(box.minX, Math.min(this.x, box.maxX));
        const closestZ = Math.max(box.minZ, Math.min(this.z, box.maxZ));
        const dx = this.x - closestX;
        const dz = this.z - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < carRadius * carRadius) {
          const dist = Math.sqrt(distSq) || 0.001;
          const overlap = carRadius - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          this.x += nx * overlap;
          this.z += nz * overlap;

          const relSpeed = Math.hypot(this.vx, this.vz);
          if (relSpeed > 3.5) {
            const impact = Math.min(1, relSpeed / 25);
            this.lastCollisionIntensity = Math.max(this.lastCollisionIntensity, impact);
            this.health = Math.max(10, this.health - impact * 7);
          }
          this.vx *= -0.25;
          this.vz *= -0.25;
        }
      }

      // Collision against Traffic & Rivals
      for (const tv of trafficVehicles) {
        const dx = this.x - tv.x;
        const dz = this.z - tv.z;
        const minD = carRadius + tv.radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minD * minD) {
          const dist = Math.sqrt(distSq) || 0.01;
          const overlap = minD - dist;
          this.x += (dx / dist) * overlap;
          this.z += (dz / dist) * overlap;
          const relSpeed = Math.hypot(this.vx, this.vz);
          if (relSpeed > 4.0) {
            const impact = Math.min(1, relSpeed / 22);
            this.lastCollisionIntensity = Math.max(this.lastCollisionIntensity, impact);
            this.health = Math.max(10, this.health - impact * 5);
          }
          this.vx *= 0.45;
          this.vz *= 0.45;
        }
      }

      // Ground height & suspension pitch/roll
      const newY = this.world.getGroundHeight(this.x, this.z);
      const dy = newY - this.y;
      this.y = newY;

      this.forwardSpeed = vFwd;
      this.lateralSpeed = vLat;
      this.speedKmh = Math.round(Math.hypot(this.vx, this.vz) * 3.6);
      this.wheelSpin += vFwd * dt / (this.carSpec.dims.wr || 0.32);

      // Drift & slip calculation
      this.slipRatio = Math.min(1, (Math.abs(vLat) / 7.5) + (handbrake && this.speedKmh > 18 ? 0.5 : 0));
      this.isDrifting = Math.abs(vLat) > 2.4 && this.speedKmh > 22;

      // Suspension weight transfer
      const targetPitch = -(driveForce * 0.0022) + (dy * 0.12);
      const targetRoll = (turnRate * Math.abs(vFwd) * 0.0028);
      this.pitch += (Math.max(-0.07, Math.min(0.07, targetPitch)) - this.pitch) * Math.min(1, dt * 8);
      this.roll += (Math.max(-0.08, Math.min(0.08, targetRoll)) - this.roll) * Math.min(1, dt * 8);

      return {
        shifted,
        impact: this.lastCollisionIntensity,
        movedDist: Math.hypot(this.x - prevX, this.z - prevZ)
      };
    }
  }

  window.GMSim.VehiclePhysics = VehiclePhysics;
})();
