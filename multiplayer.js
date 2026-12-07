/**
 * GM CAR PARKING SIMULATOR — Multiplayer-Ready Network Architecture
 * Supports real-time multi-tab BroadcastChannel sync, optional WebSocket relay,
 * and simulated online GM drivers for instant room testing.
 */
window.GMSim = window.GMSim || {};

(() => {
  'use strict';

  class MultiplayerManager {
    constructor(scene, world) {
      this.scene = scene;
      this.world = world;
      this.peerId = 'P_' + Math.random().toString(36).slice(2, 8).toUpperCase();
      this.nickname = 'TashkentDriver';
      this.roomCode = 'UZ-TASHKENT-01';
      this.channel = null;
      this.ws = null;
      this.peers = new Map(); // id -> { nick, carId, color, model, x, z, rot, speed, lastSeen, isBot, wpIdx, loop }
      this.peerGroup = new THREE.Group();
      this.scene.add(this.peerGroup);
      this.simulateBots = true;
      this.onRosterChange = null;
      this.broadcastTimer = 0;
    }

    joinRoom(roomCode, nickname, wsUrl = '', simulateBots = true) {
      this.leaveRoom();
      this.roomCode = (roomCode || 'UZ-TASHKENT-01').toUpperCase();
      this.nickname = nickname || 'TashkentDriver';
      this.simulateBots = simulateBots;

      // 1. Real-time multi-tab BroadcastChannel
      if ('BroadcastChannel' in window) {
        this.channel = new BroadcastChannel('gm_sim_room_' + this.roomCode);
        this.channel.onmessage = (ev) => this._handleMessage(ev.data);
      }

      // 2. Optional WebSocket Relay
      if (wsUrl && wsUrl.startsWith('ws')) {
        try {
          this.ws = new WebSocket(wsUrl);
          this.ws.onmessage = (ev) => {
            try {
              this._handleMessage(JSON.parse(ev.data));
            } catch (_) {}
          };
        } catch (_) {}
      }

      // 3. Simulated Online GM Peers
      if (simulateBots) {
        const botDefs = [
          { id: 'BOT_1', nick: 'Aziz_01_VIP', carId: 'malibu_xl', color: '#14171f', loopIdx: 0 },
          { id: 'BOT_2', nick: 'Sardor_Camaro', carId: 'camaro', color: '#c89e3a', loopIdx: 1 },
          { id: 'BOT_3', nick: 'Andijan_Gentra', carId: 'gentra', color: '#e9edf2', loopIdx: 2 }
        ];
        botDefs.forEach((b, i) => {
          const loop = this.world.trafficLoops[b.loopIdx % this.world.trafficLoops.length];
          const p = loop[i % loop.length];
          this._upsertPeer(b.id, {
            nick: b.nick,
            carId: b.carId,
            color: b.color,
            x: p.x,
            z: p.z,
            rot: 0,
            speed: 14,
            isBot: true,
            loop,
            wpIdx: (i + 1) % loop.length
          });
        });
      }

      this._notifyRoster();
    }

    leaveRoom() {
      if (this.channel) {
        this.channel.close();
        this.channel = null;
      }
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }
      this.peers.forEach((p) => {
        if (p.model) this.peerGroup.remove(p.model.root);
      });
      this.peers.clear();
      this._notifyRoster();
    }

    _handleMessage(msg) {
      if (!msg || msg.id === this.peerId) return;
      if (msg.type === 'state') {
        this._upsertPeer(msg.id, {
          nick: msg.nick,
          carId: msg.carId,
          color: msg.color,
          x: msg.x,
          z: msg.z,
          rot: msg.rot,
          speed: msg.speed,
          lights: msg.lights,
          isBot: false
        });
      }
    }

    _upsertPeer(id, data) {
      let peer = this.peers.get(id);
      if (!peer) {
        const spec = window.GMSim.Catalog.getCarById(data.carId || 'cobalt');
        const model = window.GMSim.CarBuilder.buildCar(
          spec,
          { color: data.color || spec.defaultColor, plateRegion: '01', plateNumber: 'MP ' + id.slice(-3) },
          { lightweight: true }
        );
        // Floating gold diamond marker above multiplayer vehicle
        const tag = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.45, 0),
          new THREE.MeshBasicMaterial({ color: 0xf5d061 })
        );
        tag.position.y = spec.dims.h + 1.05;
        model.root.add(tag);
        this.peerGroup.add(model.root);

        peer = {
          id,
          nick: data.nick || id,
          carId: data.carId || 'cobalt',
          color: data.color,
          model,
          x: data.x || 0,
          z: data.z || 0,
          targetX: data.x || 0,
          targetZ: data.z || 0,
          rot: data.rot || 0,
          targetRot: data.rot || 0,
          speed: data.speed || 0,
          lights: Boolean(data.lights),
          isBot: Boolean(data.isBot),
          loop: data.loop || null,
          wpIdx: data.wpIdx || 0,
          lastSeen: performance.now()
        };
        this.peers.set(id, peer);
        this._notifyRoster();
      } else {
        peer.targetX = data.x;
        peer.targetZ = data.z;
        peer.targetRot = data.rot;
        peer.speed = data.speed;
        peer.lights = Boolean(data.lights);
        peer.lastSeen = performance.now();
      }
    }

    broadcastState(playerState, carId, color, lightsOn) {
      const payload = {
        type: 'state',
        room: this.roomCode,
        id: this.peerId,
        nick: this.nickname,
        carId,
        color,
        x: +playerState.x.toFixed(2),
        z: +playerState.z.toFixed(2),
        rot: +playerState.rot.toFixed(3),
        speed: playerState.speedKmh,
        lights: lightsOn
      };
      if (this.channel) this.channel.postMessage(payload);
      if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(payload));
    }

    update(dt, playerState, carId, color, lightsOn, timeSec, inWorld) {
      if (!inWorld) {
        this.peerGroup.visible = false;
        return;
      }
      this.peerGroup.visible = true;

      this.broadcastTimer += dt;
      if (this.broadcastTimer >= 0.06 && playerState) {
        this.broadcastTimer = 0;
        this.broadcastState(playerState, carId, color, lightsOn);
      }

      const now = performance.now();
      for (const [id, p] of this.peers.entries()) {
        if (!p.isBot && now - p.lastSeen > 5000) {
          this.peerGroup.remove(p.model.root);
          this.peers.delete(id);
          this._notifyRoster();
          continue;
        }

        if (p.isBot && p.loop) {
          const tgt = p.loop[p.wpIdx];
          const dx = tgt.x - p.x;
          const dz = tgt.z - p.z;
          if (Math.hypot(dx, dz) < 10) p.wpIdx = (p.wpIdx + 1) % p.loop.length;
          const dRot = Math.atan2(dx, dz);
          let diff = dRot - p.rot;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          p.rot += Math.max(-2.4 * dt, Math.min(2.4 * dt, diff));
          p.x += Math.sin(p.rot) * 14 * dt;
          p.z += Math.cos(p.rot) * 14 * dt;
          p.speed = 50;
        } else {
          p.x += (p.targetX - p.x) * Math.min(1, dt * 12);
          p.z += (p.targetZ - p.z) * Math.min(1, dt * 12);
          p.rot += (p.targetRot - p.rot) * Math.min(1, dt * 12);
        }

        const y = this.world.getGroundHeight(p.x, p.z);
        p.model.root.position.set(p.x, y, p.z);
        p.model.root.rotation.y = p.rot;
        p.model.updateVisuals(dt, {
          wheelSpinDelta: (p.speed / 3.6) * dt * 2.5,
          lightsOn: lightsOn || p.lights,
          timeSec
        });
      }
    }

    getRoster() {
      const list = [{ id: this.peerId, nick: this.nickname + ' (You)', isSelf: true, isBot: false }];
      this.peers.forEach((p) => list.push({ id: p.id, nick: p.nick, carId: p.carId, isBot: p.isBot }));
      return list;
    }

    _notifyRoster() {
      if (this.onRosterChange) this.onRosterChange(this.getRoster());
    }
  }

  window.GMSim.MultiplayerManager = MultiplayerManager;
})();
