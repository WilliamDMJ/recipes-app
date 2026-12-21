import { router } from 'expo-router';

// Go back a screen. When there is nothing to go back to (the page was reloaded on this
// screen, or it was opened from a link), go to the home screen instead of doing nothing.
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
