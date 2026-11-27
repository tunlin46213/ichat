import { router, type Href } from 'expo-router';

/**
 * Back when there is somewhere to go back to; otherwise (opened from a link, a refreshed
 * web page, a cold start) go to `fallback` instead of the "GO_BACK was not handled" error.
 */
export function goBack(fallback: Href = '/chats' as Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
