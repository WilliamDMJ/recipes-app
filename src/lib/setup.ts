// The questions asked on first launch, in order: Your tastes, then the basics at home,
// then the appliances. Each screen opened with ?setup=1 shows "Step n of 3" and moves on to the next.
export const SETUP_STEPS = ['/tastes', '/basics', '/appliances'] as const;
type Step = (typeof SETUP_STEPS)[number];

/** Where to go after this setup step: the next question, or home after the last one. */
export function afterSetupStep(step: Step): string {
  const next = SETUP_STEPS[SETUP_STEPS.indexOf(step) + 1];
  return next ? `${next}?setup=1` : '/';
}

/** "Step 2 of 3" */
export function stepLabel(step: Step): string {
  return `Step ${SETUP_STEPS.indexOf(step) + 1} of ${SETUP_STEPS.length}`;
}

/**
 * The first question still to answer, or null when setup is done. People who answered
 * Your tastes before the kitchen questions existed start at the basics.
 */
export function firstSetupStep(tastesNeedsSetup: boolean, kitchenNeedsSetup: boolean): string | null {
  if (tastesNeedsSetup) return '/tastes?setup=1';
  if (kitchenNeedsSetup) return '/basics?setup=1';
  return null;
}
