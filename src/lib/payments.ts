export const COVER_STORY_PRICE: string | null = null;

export const paymentsReady = false;

export function publishLine() {
  return COVER_STORY_PRICE ? `Free to make. Publish the flipbook + PDF for ${COVER_STORY_PRICE}.` : "Free to make. Publishing opens soon.";
}
