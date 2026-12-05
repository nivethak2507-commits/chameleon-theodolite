/* ==========================================================================
   Chameleon Theodolite – Pigments & Level Configurations
   Logical Canvas Space: 1000 x 620
   ========================================================================== */

const PIGMENTS = {
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    color: '#2ee882',
    glow: 'rgba(46, 232, 130, 0.72)',
    core: '#c8ffe0',
    symbol: '◆'
  },
  amber: {
    id: 'amber',
    name: 'Amber',
    color: '#ffb830',
    glow: 'rgba(255, 184, 48, 0.72)',
    core: '#fff0c2',
    symbol: '▲'
  },
  cyan: {
    id: 'cyan',
    name: 'Cyan',
    color: '#24e0ff',
    glow: 'rgba(36, 224, 255, 0.72)',
    core: '#d2faff',
    symbol: '●'
  },
  magenta: {
    id: 'magenta',
    name: 'Magenta',
    color: '#ff4ecd',
    glow: 'rgba(255, 78, 205, 0.72)',
    core: '#ffd6f4',
    symbol: '★'
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson',
    color: '#ff4d5a',
    glow: 'rgba(255, 77, 90, 0.72)',
    core: '#ffd5d8',
    symbol: '■'
  }
};

const LEVELS = [
  {
    id: 1,
    number: 1,
    name: 'Canopy Crossing',
    difficulty: 'Easy',
    difficultyClass: 'badge-easy',
    description:
      'Learn to aim, shift pigments, and forge opposing-charge laser viaducts across a sunlit jungle chasm.',
    timeLimit: 150,
    unlimitedAttempts: true,
    availablePigments: ['emerald', 'amber'],
    theme: {
      skyTop: '#071c16',
      skyBottom: '#0b2d23',
      chasmTop: '#030d0a',
      chasmBottom: '#071b16',
      cliffColor: '#13382a',
      cliffHighlight: '#215741',
      vineColor: '#1f6f4a'
    },
    chasmBands: [
      { x: 255, y: 0, w: 120, h: 620, tilt: 28 },
      { x: 510, y: 0, w: 115, h: 620, tilt: -22 },
      { x: 735, y: 0, w: 100, h: 620, tilt: 18 }
    ],
    nodes: [
      {
        id: 'base',
        label: 'Origin',
        x: 160,
        y: 310,
        charge: '+',
        pigment: 'emerald',
        isOrigin: true
      },
      {
        id: 'n1',
        label: 'N1',
        x: 430,
        y: 185,
        charge: '-',
        pigment: 'emerald',
        isOrigin: false
      },
      {
        id: 'n2',
        label: 'N2',
        x: 670,
        y: 410,
        charge: '+',
        pigment: 'amber',
        isOrigin: false
      },
      {
        id: 'n3',
        label: 'N3',
        x: 855,
        y: 205,
        charge: '-',
        pigment: 'emerald',
        isOrigin: false
      }
    ],
    obstacles: [
      { x: 445, y: 465, r: 42, label: 'Moss Monolith' }
    ],
    predatorEyes: [
      {
        x1: 660,
        y1: 110,
        x2: 785,
        y2: 110,
        speed: 0.28,
        radius: 23,
        active: false,
        phase: 0
      }
    ],
    tutorialSteps: [
      'Step 1: Aim at N1 (Emerald, −) by dragging with the mouse or pressing ← ↑ ↓ →. Match Emerald with C, then press SPACE to fire!',
      'Step 2: Great! Now press C to switch pigment to Amber, aim at N2 (Amber, +), and press SPACE to bridge the chasm.',
      'Step 3: Switch back to Emerald (C) and link N3 (Emerald, −). Notice opposite charges (+ ↔ −) connect cleanly!'
    ]
  },

  {
    id: 2,
    number: 2,
    name: 'Mist Gorge Relay',
    difficulty: 'Medium',
    difficultyClass: 'badge-medium',
    description:
      'Plan your connection sequence around stone monoliths, avoid same-charge rail traps, and time shots past patrolling predator eyes.',
    timeLimit: 95,
    unlimitedAttempts: false,
    availablePigments: ['emerald', 'amber', 'cyan', 'magenta'],
    theme: {
      skyTop: '#081726',
      skyBottom: '#102838',
      chasmTop: '#030912',
      chasmBottom: '#081523',
      cliffColor: '#133142',
      cliffHighlight: '#235169',
      vineColor: '#1b666b'
    },
    chasmBands: [
      { x: 200, y: 0, w: 95, h: 620, tilt: 22 },
      { x: 425, y: 0, w: 115, h: 620, tilt: -18 },
      { x: 670, y: 0, w: 115, h: 620, tilt: 24 }
    ],
    nodes: [
      {
        id: 'base',
        label: 'Origin',
        x: 125,
        y: 310,
        charge: '+',
        pigment: 'cyan',
        isOrigin: true
      },
      {
        id: 'n1',
        label: 'N1',
        x: 325,
        y: 155,
        charge: '-',
        pigment: 'cyan',
        isOrigin: false
      },
      {
        id: 'n2',
        label: 'N2',
        x: 355,
        y: 470,
        charge: '-',
        pigment: 'amber',
        isOrigin: false
      },
      {
        id: 'n3',
        label: 'N3',
        x: 590,
        y: 290,
        charge: '+',
        pigment: 'magenta',
        isOrigin: false
      },
      {
        id: 'n4',
        label: 'N4',
        x: 830,
        y: 150,
        charge: '-',
        pigment: 'emerald',
        isOrigin: false
      },
      {
        id: 'n5',
        label: 'N5',
        x: 845,
        y: 465,
        charge: '-',
        pigment: 'amber',
        isOrigin: false
      }
    ],
    obstacles: [
      { x: 360, y: 300, r: 44, label: 'Gorge Pillar' },
      { x: 580, y: 145, r: 38, label: 'Rune Stone' },
      { x: 640, y: 465, r: 38, label: 'Vine Cairn' }
    ],
    predatorEyes: [
      {
        x1: 465,
        y1: 180,
        x2: 465,
        y2: 415,
        speed: 0.58,
        radius: 22,
        active: true,
        phase: 0.2
      },
      {
        x1: 715,
        y1: 175,
        x2: 715,
        y2: 425,
        speed: 0.64,
        radius: 22,
        active: true,
        phase: 2.1
      }
    ],
    tutorialSteps: []
  },

  {
    id: 3,
    number: 3,
    name: 'Obsidian Abyss',
    difficulty: 'Hard',
    difficultyClass: 'badge-hard',
    description:
      'Navigate narrow chasm corridors across 8 energy nodes, 5 chromatic pigments, strict charge balancing, and fast camouflage predator eyes.',
    timeLimit: 75,
    unlimitedAttempts: false,
    availablePigments: ['emerald', 'amber', 'cyan', 'magenta', 'crimson'],
    theme: {
      skyTop: '#160a1e',
      skyBottom: '#26112b',
      chasmTop: '#08030c',
      chasmBottom: '#130719',
      cliffColor: '#2d1838',
      cliffHighlight: '#4a2959',
      vineColor: '#5c265e'
    },
    chasmBands: [
      { x: 165, y: 0, w: 72, h: 620, tilt: 16 },
      { x: 335, y: 0, w: 88, h: 620, tilt: -14 },
      { x: 545, y: 0, w: 92, h: 620, tilt: 18 },
      { x: 755, y: 0, w: 90, h: 620, tilt: -16 }
    ],
    nodes: [
      {
        id: 'base',
        label: 'Origin',
        x: 105,
        y: 310,
        charge: '+',
        pigment: 'emerald',
        isOrigin: true
      },
      {
        id: 'n1',
        label: 'N1',
        x: 260,
        y: 135,
        charge: '-',
        pigment: 'cyan',
        isOrigin: false
      },
      {
        id: 'n2',
        label: 'N2',
        x: 260,
        y: 485,
        charge: '-',
        pigment: 'amber',
        isOrigin: false
      },
      {
        id: 'n3',
        label: 'N3',
        x: 470,
        y: 220,
        charge: '+',
        pigment: 'magenta',
        isOrigin: false
      },
      {
        id: 'n4',
        label: 'N4',
        x: 470,
        y: 405,
        charge: '+',
        pigment: 'crimson',
        isOrigin: false
      },
      {
        id: 'n5',
        label: 'N5',
        x: 675,
        y: 130,
        charge: '-',
        pigment: 'emerald',
        isOrigin: false
      },
      {
        id: 'n6',
        label: 'N6',
        x: 685,
        y: 310,
        charge: '-',
        pigment: 'cyan',
        isOrigin: false
      },
      {
        id: 'n7',
        label: 'N7',
        x: 675,
        y: 495,
        charge: '-',
        pigment: 'amber',
        isOrigin: false
      },
      {
        id: 'n8',
        label: 'N8',
        x: 895,
        y: 310,
        charge: '+',
        pigment: 'magenta',
        isOrigin: false
      }
    ],
    obstacles: [
      { x: 285, y: 310, r: 50, label: 'Abyssal Monolith' },
      { x: 470, y: 110, r: 34, label: 'Canopy Spire' },
      { x: 470, y: 515, r: 34, label: 'Root Spire' },
      { x: 575, y: 310, r: 30, label: 'Prism Obelisk' },
      { x: 790, y: 205, r: 28, label: 'Obsidian Shard' }
    ],
    predatorEyes: [
      {
        x1: 365,
        y1: 115,
        x2: 365,
        y2: 265,
        speed: 1.35,
        radius: 20,
        active: true,
        phase: 0.4
      },
      {
        x1: 365,
        y1: 355,
        x2: 365,
        y2: 505,
        speed: 1.45,
        radius: 20,
        active: true,
        phase: 1.8
      },
      {
        x1: 580,
        y1: 140,
        x2: 580,
        y2: 480,
        speed: 1.25,
        radius: 21,
        active: true,
        phase: 0.9
      },
      {
        x1: 790,
        y1: 260,
        x2: 790,
        y2: 470,
        speed: 1.5,
        radius: 20,
        active: true,
        phase: 2.5
      }
    ],
    tutorialSteps: []
  }
];
