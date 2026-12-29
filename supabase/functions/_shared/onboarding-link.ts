/** How long a set-password link from our own e-mails stays valid. */
export const ONBOARDING_LINK_DAYS = 7;

export function onboardingLinkExpiry(now: Date = new Date()): string {
  return new Date(now.getTime() + ONBOARDING_LINK_DAYS * 24 * 60 * 60 * 1000).toISOString();
}
