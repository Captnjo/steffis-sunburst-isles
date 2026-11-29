import { WORLD1_LEVELS, stage1_1, stage1_2, stage1_3 } from './world1.js';
import { WORLD2_LEVELS, stage2_1, stage2_2, stage2_3 } from './world2.js';
import { WORLD3_LEVELS, stage3_1, stage3_2, stage3_3 } from './world3.js';
import { WORLD4_LEVELS, stage4_1, stage4_2, stage4_3 } from './world4.js';

export const WORLDS = [
  { id: 1, name: 'Sunlit Meadow', theme: 'meadow' },
  { id: 2, name: 'Canopy Bridges', theme: 'canopy' },
  { id: 3, name: 'Ember Ruins', theme: 'ruins' },
  { id: 4, name: 'Prism Vortex', theme: 'vortex' },
];

export const LEVELS = [
  ...WORLD1_LEVELS,
  ...WORLD2_LEVELS,
  ...WORLD3_LEVELS,
  ...WORLD4_LEVELS,
];

export {
  WORLD1_LEVELS,
  WORLD2_LEVELS,
  WORLD3_LEVELS,
  WORLD4_LEVELS,
  stage1_1,
  stage1_2,
  stage1_3,
  stage2_1,
  stage2_2,
  stage2_3,
  stage3_1,
  stage3_2,
  stage3_3,
  stage4_1,
  stage4_2,
  stage4_3,
};

// Backwards-compatible aliases pointing to each World's opening stage (meadow, canopy, ruins, vortex)
export const level1 = stage1_1;
export const level2 = stage2_1;
export const level3 = stage3_1;
export const level4 = stage4_1;
