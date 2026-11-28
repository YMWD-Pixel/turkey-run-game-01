// The farmer: a small state machine that chases, searches and corners.
// He lives a `gap` of pixels behind the turkey; when the gap closes to zero
// the turkey is caught. The world tells him what happened (stumble, hide,
// clean running) and he decides how fast the gap moves.

import { FARMER } from './config.js';

export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_SPRINT = 'sprint';

export function createFarmer() {
  return {
    gap: FARMER.startGap,
    state: FARMER_CHASE,
    /** Seconds left in the current search, while the turkey hides. */
    searchTime: 0,
    /** How long the farmer has been sprinting, for the leg animation. */
    sprintTime: 0,
    /** True while the turkey was just spotted, for the "!" feedback. */
    spottedFlash: 0,
  };
}

export function resetFarmer(farmer) {
  farmer.gap = FARMER.startGap;
  farmer.state = FARMER_CHASE;
  farmer.searchTime = 0;
  farmer.sprintTime = 0;
  farmer.spottedFlash = 0;
}

/** The turkey stumbled into something: the farmer closes in fast. */
export function farmerOnStumble(farmer) {
  farmer.gap = Math.max(FARMER.caughtGap, farmer.gap - FARMER.stumbleLoss);
  farmer.spottedFlash = 0.9;
  if (farmer.gap <= FARMER.sprintGap) farmer.state = FARMER_SPRINT;
}

/** The turkey slipped into a haystack: the farmer stops and searches. */
export function farmerOnHide(farmer) {
  farmer.state = FARMER_SEARCH;
  farmer.searchTime = 1.5;
  farmer.gap = Math.min(FARMER.restGap + 60, farmer.gap + FARMER.hideGain);
}

/** The turkey came out of hiding: the farmer resumes the chase. */
export function farmerOnReveal(farmer) {
  if (farmer.state === FARMER_SEARCH) farmer.state = FARMER_CHASE;
}

export function stepFarmer(farmer, dt, turkeyHidden) {
  if (farmer.spottedFlash > 0) farmer.spottedFlash -= dt;
  if (farmer.state === FARMER_SEARCH) {
    farmer.searchTime -= dt;
    if (farmer.searchTime <= 0) farmer.state = FARMER_CHASE;
    return;
  }
  if (turkeyHidden) return;
  if (farmer.gap <= FARMER.sprintGap) {
    farmer.state = FARMER_SPRINT;
    farmer.sprintTime += dt;
    farmer.gap = Math.max(FARMER.caughtGap, farmer.gap - FARMER.sprintClosePerSecond * dt);
  } else {
    farmer.state = FARMER_CHASE;
    farmer.sprintTime = 0;
    farmer.gap = Math.min(FARMER.restGap, farmer.gap + FARMER.recoverPerSecond * dt);
  }
}

/** True when the farmer has caught the turkey. */
export function farmerHasCaught(farmer) {
  return farmer.gap <= FARMER.caughtGap;
}
