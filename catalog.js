/**
 * GM CAR PARKING SIMULATOR — Vehicle Catalog (32 GM/Chevrolet Models) & Missions
 */
window.GMSim = window.GMSim || {};

(() => {
  'use strict';

  const PAINT_PALETTE = [
    { name: 'Summit White', hex: '#e9edf2', metal: 0.35, rough: 0.24 },
    { name: 'Obsidian Black', hex: '#14171f', metal: 0.72, rough: 0.18 },
    { name: 'Gan Metallic Silver', hex: '#a9b3c1', metal: 0.85, rough: 0.20 },
    { name: 'Dark Moon Blue', hex: '#1b355c', metal: 0.78, rough: 0.20 },
    { name: 'Tashkent Gold', hex: '#c89e3a', metal: 0.88, rough: 0.18 },
    { name: 'Red Hot Sport', hex: '#b81d2a', metal: 0.65, rough: 0.20 },
    { name: 'Satin Steel Gray', hex: '#4f5866', metal: 0.82, rough: 0.22 },
    { name: 'Emerald Oasis', hex: '#175948', metal: 0.74, rough: 0.22 },
    { name: 'Silk Pearl Cream', hex: '#dcd2be', metal: 0.48, rough: 0.26 },
    { name: 'Rapid Blue RS', hex: '#1877d2', metal: 0.75, rough: 0.19 },
    { name: 'Burst Orange', hex: '#d95b16', metal: 0.72, rough: 0.20 },
    { name: 'Royal Plum', hex: '#4e2252', metal: 0.78, rough: 0.20 },
    { name: 'Desert Sand', hex: '#9b8362', metal: 0.60, rough: 0.28 },
    { name: 'Matte Stealth', hex: '#23262d', metal: 0.25, rough: 0.58 }
  ];

  // Archetypes define overall 3D silhouette and proportions
  // Dimensions in meters: w (width), h (total height), l (length), wb (wheelbase), wr (wheel radius), gc (ground clearance)
  const GM_CARS = [
    {
      id: 'cobalt', name: 'Chevrolet Cobalt', category: 'sedan', archetype: 'sedan_compact',
      price: 14500000, hp: 106, topSpeed: 185, accel: 10.5, handling: 74, braking: 74, drivetrain: 'FWD',
      engineType: 'i4', defaultColor: '#e9edf2',
      dims: { w: 1.76, h: 1.50, l: 4.48, wb: 2.62, wr: 0.31, gc: 0.17 },
      style: { grille: 'split', lights: 'tall_swept', tail: 'block', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'lacetti', name: 'Chevrolet Lacetti', category: 'sedan', archetype: 'sedan_compact',
      price: 16000000, hp: 109, topSpeed: 190, accel: 10.2, handling: 76, braking: 76, drivetrain: 'FWD',
      engineType: 'i4', defaultColor: '#a9b3c1',
      dims: { w: 1.75, h: 1.46, l: 4.51, wb: 2.60, wr: 0.31, gc: 0.16 },
      style: { grille: 'chrome_bar', lights: 'almond', tail: 'classic_wide', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'nexia1', name: 'Chevrolet Nexia 1', category: 'sedan', archetype: 'sedan_classic',
      price: 7500000, hp: 85, topSpeed: 170, accel: 12.0, handling: 68, braking: 65, drivetrain: 'FWD',
      engineType: 'i4_classic', defaultColor: '#dcd2be',
      dims: { w: 1.68, h: 1.40, l: 4.48, wb: 2.52, wr: 0.29, gc: 0.16 },
      style: { grille: 'classic_slot', lights: 'rect', tail: 'rect', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'nexia2', name: 'Chevrolet Nexia 2', category: 'sedan', archetype: 'sedan_classic',
      price: 9200000, hp: 109, topSpeed: 185, accel: 10.6, handling: 71, braking: 68, drivetrain: 'FWD',
      engineType: 'i4_classic', defaultColor: '#4f5866',
      dims: { w: 1.69, h: 1.41, l: 4.49, wb: 2.52, wr: 0.29, gc: 0.16 },
      style: { grille: 'split', lights: 'twin_lens', tail: 'sleek_rect', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'nexia3', name: 'Chevrolet Nexia 3', category: 'sedan', archetype: 'sedan_compact',
      price: 12800000, hp: 106, topSpeed: 184, accel: 10.7, handling: 73, braking: 73, drivetrain: 'FWD',
      engineType: 'i4', defaultColor: '#1b355c',
      dims: { w: 1.74, h: 1.50, l: 4.33, wb: 2.48, wr: 0.30, gc: 0.16 },
      style: { grille: 'dual_port', lights: 'sharp', tail: 'split_bar', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'gentra', name: 'Chevrolet Gentra', category: 'sedan', archetype: 'sedan_compact',
      price: 17500000, hp: 107, topSpeed: 192, accel: 10.0, handling: 77, braking: 77, drivetrain: 'FWD',
      engineType: 'i4', defaultColor: '#14171f',
      dims: { w: 1.76, h: 1.46, l: 4.52, wb: 2.60, wr: 0.31, gc: 0.16 },
      style: { grille: 'honeycomb', lights: 'sleek_projector', tail: 'led_wrap', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'malibu', name: 'Chevrolet Malibu', category: 'sedan', archetype: 'sedan_exec',
      price: 29000000, hp: 169, topSpeed: 215, accel: 8.6, handling: 80, braking: 82, drivetrain: 'FWD',
      engineType: 'i4_turbo', defaultColor: '#a9b3c1',
      dims: { w: 1.85, h: 1.46, l: 4.86, wb: 2.74, wr: 0.34, gc: 0.15 },
      style: { grille: 'dual_port', lights: 'quad_led', tail: 'camaro_twin', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'malibu2', name: 'Chevrolet Malibu 2', category: 'sedan', archetype: 'sedan_exec',
      price: 38000000, hp: 253, topSpeed: 245, accel: 6.4, handling: 84, braking: 86, drivetrain: 'FWD',
      engineType: 'i4_turbo', defaultColor: '#e9edf2',
      dims: { w: 1.86, h: 1.45, l: 4.93, wb: 2.83, wr: 0.35, gc: 0.14 },
      style: { grille: 'wide_chrome', lights: 'blade_led', tail: 'l_bar', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'malibu_xl', name: 'Chevrolet Malibu XL', category: 'sedan', archetype: 'sedan_exec',
      price: 44000000, hp: 260, topSpeed: 252, accel: 6.1, handling: 85, braking: 88, drivetrain: 'FWD',
      engineType: 'i4_turbo', defaultColor: '#14171f',
      dims: { w: 1.87, h: 1.45, l: 4.98, wb: 2.86, wr: 0.36, gc: 0.14 },
      style: { grille: 'wide_black', lights: 'blade_led', tail: 'y_led', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'onix', name: 'Chevrolet Onix', category: 'sedan', archetype: 'sedan_compact',
      price: 21500000, hp: 132, topSpeed: 205, accel: 8.8, handling: 81, braking: 80, drivetrain: 'FWD',
      engineType: 'i3_turbo', defaultColor: '#b81d2a',
      dims: { w: 1.75, h: 1.47, l: 4.47, wb: 2.60, wr: 0.32, gc: 0.16 },
      style: { grille: 'honeycomb', lights: 'blade_led', tail: 'c_led', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'tracker', name: 'Chevrolet Tracker', category: 'suv', archetype: 'crossover',
      price: 26500000, hp: 132, topSpeed: 198, accel: 9.0, handling: 79, braking: 79, drivetrain: 'FWD',
      engineType: 'i3_turbo', defaultColor: '#1877d2',
      dims: { w: 1.79, h: 1.63, l: 4.27, wb: 2.57, wr: 0.35, gc: 0.19 },
      style: { grille: 'wide_black', lights: 'split_drl', tail: 'c_led', doorsOpen: true, roofRack: true, bed: false }
    },
    {
      id: 'equinox', name: 'Chevrolet Equinox', category: 'suv', archetype: 'crossover',
      price: 41000000, hp: 252, topSpeed: 225, accel: 7.0, handling: 81, braking: 83, drivetrain: 'AWD',
      engineType: 'i4_turbo', defaultColor: '#4f5866',
      dims: { w: 1.85, h: 1.66, l: 4.65, wb: 2.73, wr: 0.37, gc: 0.20 },
      style: { grille: 'wide_chrome', lights: 'sharp_led', tail: 'l_bar', doorsOpen: true, roofRack: true, bed: false }
    },
    {
      id: 'captiva', name: 'Chevrolet Captiva', category: 'suv', archetype: 'crossover',
      price: 33000000, hp: 167, topSpeed: 200, accel: 9.5, handling: 76, braking: 78, drivetrain: 'AWD',
      engineType: 'i4_turbo', defaultColor: '#e9edf2',
      dims: { w: 1.85, h: 1.75, l: 4.68, wb: 2.71, wr: 0.37, gc: 0.21 },
      style: { grille: 'dual_port', lights: 'split_drl', tail: 'wide_led', doorsOpen: true, roofRack: true, bed: false }
    },
    {
      id: 'traverse', name: 'Chevrolet Traverse', category: 'suv', archetype: 'suv_full',
      price: 68000000, hp: 318, topSpeed: 228, accel: 6.7, handling: 77, braking: 82, drivetrain: 'AWD',
      engineType: 'v6', defaultColor: '#14171f',
      dims: { w: 2.00, h: 1.80, l: 5.18, wb: 3.07, wr: 0.40, gc: 0.21 },
      style: { grille: 'wide_chrome', lights: 'sharp_led', tail: 'c_led', doorsOpen: true, roofRack: true, bed: false }
    },
    {
      id: 'tahoe', name: 'Chevrolet Tahoe', category: 'suv', archetype: 'suv_full',
      price: 110000000, hp: 420, topSpeed: 230, accel: 6.2, handling: 74, braking: 82, drivetrain: '4WD',
      engineType: 'v8', defaultColor: '#14171f',
      dims: { w: 2.06, h: 1.93, l: 5.35, wb: 3.07, wr: 0.43, gc: 0.24 },
      style: { grille: 'luxury_chrome', lights: 'c_clamp', tail: 'vertical_suv', doorsOpen: true, roofRack: true, bed: false }
    },
    {
      id: 'camaro', name: 'Chevrolet Camaro', category: 'sport', archetype: 'muscle',
      price: 78000000, hp: 455, topSpeed: 285, accel: 4.1, handling: 88, braking: 90, drivetrain: 'RWD',
      engineType: 'v8_muscle', defaultColor: '#c89e3a',
      dims: { w: 1.90, h: 1.35, l: 4.78, wb: 2.81, wr: 0.36, gc: 0.13 },
      style: { grille: 'muscle_slot', lights: 'angry_halo', tail: 'camaro_twin', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'corvette', name: 'Chevrolet Corvette', category: 'sport', archetype: 'supercar',
      price: 145000000, hp: 670, topSpeed: 325, accel: 2.9, handling: 96, braking: 96, drivetrain: 'RWD',
      engineType: 'v8_super', defaultColor: '#b81d2a',
      dims: { w: 1.94, h: 1.23, l: 4.63, wb: 2.72, wr: 0.36, gc: 0.11 },
      style: { grille: 'aero_splitter', lights: 'supercar_blade', tail: 'quad_blade', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'impala', name: 'Chevrolet Impala', category: 'sedan', archetype: 'sedan_exec',
      price: 35000000, hp: 305, topSpeed: 242, accel: 6.3, handling: 80, braking: 82, drivetrain: 'FWD',
      engineType: 'v6', defaultColor: '#1b355c',
      dims: { w: 1.86, h: 1.49, l: 5.11, wb: 2.84, wr: 0.35, gc: 0.15 },
      style: { grille: 'wide_chrome', lights: 'projector_wide', tail: 'wide_led', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'cruze', name: 'Chevrolet Cruze', category: 'sedan', archetype: 'sedan_compact',
      price: 19500000, hp: 153, topSpeed: 210, accel: 8.2, handling: 82, braking: 81, drivetrain: 'FWD',
      engineType: 'i4_turbo', defaultColor: '#1877d2',
      dims: { w: 1.80, h: 1.46, l: 4.66, wb: 2.70, wr: 0.33, gc: 0.15 },
      style: { grille: 'dual_port', lights: 'sharp_led', tail: 'camaro_twin', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'spark', name: 'Chevrolet Spark', category: 'utility', archetype: 'hatch_micro',
      price: 10500000, hp: 85, topSpeed: 172, accel: 11.4, handling: 83, braking: 76, drivetrain: 'FWD',
      engineType: 'i4_classic', defaultColor: '#175948',
      dims: { w: 1.60, h: 1.52, l: 3.64, wb: 2.38, wr: 0.28, gc: 0.15 },
      style: { grille: 'dual_port', lights: 'tall_swept', tail: 'hatch_vert', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'matiz', name: 'Chevrolet Matiz', category: 'utility', archetype: 'hatch_micro',
      price: 6200000, hp: 52, topSpeed: 150, accel: 14.2, handling: 80, braking: 70, drivetrain: 'FWD',
      engineType: 'i3_micro', defaultColor: '#d95b16',
      dims: { w: 1.50, h: 1.49, l: 3.50, wb: 2.34, wr: 0.26, gc: 0.15 },
      style: { grille: 'smile_slot', lights: 'round_pod', tail: 'hatch_round', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'damas', name: 'Chevrolet Damas', category: 'utility', archetype: 'microvan',
      price: 9600000, hp: 38, topSpeed: 125, accel: 16.5, handling: 64, braking: 62, drivetrain: 'RWD',
      engineType: 'i3_micro', defaultColor: '#e9edf2',
      dims: { w: 1.42, h: 1.92, l: 3.49, wb: 1.84, wr: 0.25, gc: 0.17 },
      style: { grille: 'van_slat', lights: 'rect', tail: 'vert_van', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'labo', name: 'Chevrolet Labo', category: 'utility', archetype: 'minitruck',
      price: 9900000, hp: 38, topSpeed: 122, accel: 16.8, handling: 65, braking: 64, drivetrain: 'RWD',
      engineType: 'i3_micro', defaultColor: '#e9edf2',
      dims: { w: 1.42, h: 1.76, l: 3.52, wb: 1.84, wr: 0.25, gc: 0.18 },
      style: { grille: 'van_slat', lights: 'rect', tail: 'truck_tail', doorsOpen: true, roofRack: false, bed: true }
    },
    {
      id: 'orlando', name: 'Chevrolet Orlando', category: 'suv', archetype: 'crossover',
      price: 27000000, hp: 163, topSpeed: 202, accel: 9.2, handling: 76, braking: 78, drivetrain: 'FWD',
      engineType: 'i4_turbo', defaultColor: '#dcd2be',
      dims: { w: 1.84, h: 1.64, l: 4.65, wb: 2.76, wr: 0.35, gc: 0.18 },
      style: { grille: 'dual_port', lights: 'rect', tail: 'wide_led', doorsOpen: true, roofRack: true, bed: false }
    },
    {
      id: 'blazer', name: 'Chevrolet Blazer', category: 'suv', archetype: 'crossover',
      price: 54000000, hp: 308, topSpeed: 235, accel: 6.2, handling: 84, braking: 85, drivetrain: 'AWD',
      engineType: 'v6', defaultColor: '#b81d2a',
      dims: { w: 1.95, h: 1.70, l: 4.86, wb: 2.86, wr: 0.39, gc: 0.20 },
      style: { grille: 'honeycomb', lights: 'split_drl', tail: 'y_led', doorsOpen: true, roofRack: true, bed: false }
    },
    {
      id: 'suburban', name: 'Chevrolet Suburban', category: 'suv', archetype: 'suv_full',
      price: 125000000, hp: 420, topSpeed: 225, accel: 6.5, handling: 72, braking: 80, drivetrain: '4WD',
      engineType: 'v8', defaultColor: '#14171f',
      dims: { w: 2.06, h: 1.93, l: 5.73, wb: 3.41, wr: 0.43, gc: 0.24 },
      style: { grille: 'luxury_chrome', lights: 'c_clamp', tail: 'vertical_suv', doorsOpen: true, roofRack: true, bed: false }
    },
    {
      id: 'silverado', name: 'Chevrolet Silverado', category: 'utility', archetype: 'pickup',
      price: 89000000, hp: 420, topSpeed: 215, accel: 6.1, handling: 73, braking: 80, drivetrain: '4WD',
      engineType: 'v8', defaultColor: '#1b355c',
      dims: { w: 2.06, h: 1.92, l: 5.88, wb: 3.74, wr: 0.43, gc: 0.26 },
      style: { grille: 'luxury_chrome', lights: 'c_clamp', tail: 'truck_tail', doorsOpen: true, roofRack: false, bed: true }
    },
    {
      id: 'colorado', name: 'Chevrolet Colorado', category: 'utility', archetype: 'pickup',
      price: 62000000, hp: 310, topSpeed: 210, accel: 6.8, handling: 77, braking: 81, drivetrain: '4WD',
      engineType: 'i4_turbo', defaultColor: '#9b8362',
      dims: { w: 1.90, h: 1.81, l: 5.41, wb: 3.34, wr: 0.40, gc: 0.25 },
      style: { grille: 'wide_black', lights: 'sharp_led', tail: 'truck_tail', doorsOpen: true, roofRack: false, bed: true }
    },
    {
      id: 'aveo', name: 'Chevrolet Aveo', category: 'sedan', archetype: 'sedan_compact',
      price: 11200000, hp: 101, topSpeed: 180, accel: 11.2, handling: 75, braking: 74, drivetrain: 'FWD',
      engineType: 'i4_classic', defaultColor: '#a9b3c1',
      dims: { w: 1.73, h: 1.51, l: 4.39, wb: 2.52, wr: 0.30, gc: 0.16 },
      style: { grille: 'dual_port', lights: 'twin_lens', tail: 'block', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'volt', name: 'Chevrolet Volt', category: 'sedan', archetype: 'sedan_exec',
      price: 34000000, hp: 149, topSpeed: 205, accel: 7.9, handling: 83, braking: 84, drivetrain: 'FWD',
      engineType: 'ev_hybrid', defaultColor: '#e9edf2',
      dims: { w: 1.81, h: 1.43, l: 4.58, wb: 2.69, wr: 0.33, gc: 0.14 },
      style: { grille: 'ev_closed', lights: 'blade_led', tail: 'l_bar', doorsOpen: true, roofRack: false, bed: false }
    },
    {
      id: 'trailblazer', name: 'Chevrolet Trailblazer', category: 'suv', archetype: 'crossover',
      price: 42000000, hp: 236, topSpeed: 215, accel: 7.8, handling: 79, braking: 82, drivetrain: '4WD',
      engineType: 'i4_turbo', defaultColor: '#c89e3a',
      dims: { w: 1.88, h: 1.76, l: 4.72, wb: 2.79, wr: 0.38, gc: 0.22 },
      style: { grille: 'wide_black', lights: 'split_drl', tail: 'vertical_suv', doorsOpen: true, roofRack: true, bed: false }
    },
    {
      id: 'monza', name: 'Chevrolet Monza RS', category: 'sedan', archetype: 'sedan_compact',
      price: 23500000, hp: 163, topSpeed: 218, accel: 7.7, handling: 84, braking: 83, drivetrain: 'FWD',
      engineType: 'i4_turbo', defaultColor: '#b81d2a',
      dims: { w: 1.80, h: 1.46, l: 4.65, wb: 2.64, wr: 0.33, gc: 0.15 },
      style: { grille: 'honeycomb', lights: 'blade_led', tail: 'y_led', doorsOpen: true, roofRack: false, bed: false }
    }
  ];

  // 10 Progressive Parking Missions across Tashkent, Mall, Bridge, and Andijan Mahalla
  const PARKING_MISSIONS = [
    {
      id: 1, title: 'Chorsu Mall — Front Bay', district: 'Tashkent Center',
      start: { x: -88, z: -60, rot: 0 },
      target: { x: -72, z: -84, rot: Math.PI },
      reward: 1500000, timeLimit: 90,
      hint: 'Pull straight into the illuminated VIP bay at Chorsu Plaza.'
    },
    {
      id: 2, title: 'Amir Temur Parallel Curb', district: 'Tashkent Avenue',
      start: { x: 24, z: -96, rot: Math.PI / 2 },
      target: { x: 48, z: -108, rot: Math.PI / 2 },
      reward: 1800000, timeLimit: 95,
      hint: 'Parallel park neatly between the boulevard bollards.'
    },
    {
      id: 3, title: 'GM Showroom VIP Delivery', district: 'Dealership Lot',
      start: { x: -165, z: 22, rot: -Math.PI / 2 },
      target: { x: -190, z: 42, rot: 0 },
      reward: 2000000, timeLimit: 100,
      hint: 'Back or nose into the GM Uzbekistan VIP glass entrance bay.'
    },
    {
      id: 4, title: 'Andijan Mahalla Courtyard', district: 'Andijan Quarter',
      start: { x: 180, z: 120, rot: Math.PI },
      target: { x: 210, z: 155, rot: -Math.PI / 2 },
      reward: 2300000, timeLimit: 110,
      hint: 'Navigate the narrow mahalla alley and park inside the courtyard.'
    },
    {
      id: 5, title: 'Uzneftegaz Tanker Lane', district: 'Fuel Station',
      start: { x: -12, z: 140, rot: 0 },
      target: { x: 16, z: 168, rot: 0 },
      reward: 2400000, timeLimit: 90,
      hint: 'Align cleanly beside Pump #2 under the canopy.'
    },
    {
      id: 6, title: 'Uz-Tuning Lift Precision', district: 'Tuning Garage',
      start: { x: 128, z: -78, rot: Math.PI },
      target: { x: 158, z: -102, rot: Math.PI },
      reward: 2600000, timeLimit: 95,
      hint: 'Center the vehicle carefully inside the Uz-Tuning service bay.'
    },
    {
      id: 7, title: 'Canal Bridge Overlook Bay', district: 'Anhor Canal Bridge',
      start: { x: -45, z: 235, rot: Math.PI / 2 },
      target: { x: 12, z: 268, rot: 0 },
      reward: 2900000, timeLimit: 105,
      hint: 'Cross the Anhor canal approach and tuck into the riverside spot.'
    },
    {
      id: 8, title: 'Reverse VIP Parking', district: 'Tashkent Business District',
      start: { x: -120, z: -160, rot: 0 },
      target: { x: -148, z: -195, rot: Math.PI },
      reward: 3100000, timeLimit: 110,
      hint: 'Reverse into the executive bay facing outward.'
    },
    {
      id: 9, title: 'Andijan Bazaar Tight Slot', district: 'Andijan Market',
      start: { x: 245, z: 55, rot: -Math.PI / 2 },
      target: { x: 272, z: 88, rot: Math.PI },
      reward: 3300000, timeLimit: 115,
      hint: 'Avoid market stalls and lock into the tight corner bay.'
    },
    {
      id: 10, title: 'Grand Master Plaza Finals', district: 'Mustaqillik Square',
      start: { x: 0, z: -240, rot: Math.PI },
      target: { x: 56, z: -180, rot: -Math.PI / 2 },
      reward: 4000000, timeLimit: 120,
      hint: 'High-speed approach to the ceremonial plaza VIP bay with zero damage!'
    }
  ];

  // Checkpoints for City Racing & Time Trial
  const RACE_CHECKPOINTS = [
    { x: 0, z: -120 },
    { x: 120, z: -120 },
    { x: 240, z: 0 },
    { x: 240, z: 180 },
    { x: 120, z: 240 },
    { x: -120, z: 240 },
    { x: -240, z: 120 },
    { x: -240, z: -120 },
    { x: 0, z: -120 }
  ];

  const TIME_TRIAL_CHECKPOINTS = [
    { x: -120, z: -120 },
    { x: 0, z: -120 },
    { x: 120, z: 0 },
    { x: 120, z: 240 },
    { x: -120, z: 240 },
    { x: -120, z: 0 }
  ];

  window.GMSim.Catalog = {
    PAINT_PALETTE,
    GM_CARS,
    PARKING_MISSIONS,
    RACE_CHECKPOINTS,
    TIME_TRIAL_CHECKPOINTS,
    getCarById: (id) => GM_CARS.find((c) => c.id === id) || GM_CARS[0],
    formatUZS: (num) => Math.round(num).toLocaleString('en-US')
  };
})();
