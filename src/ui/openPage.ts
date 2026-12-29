/**
 * Opens a page in a new tab, so the game (and a run paused behind the menu)
 * stays where it is. False when the browser refused it: a gamepad's press
 * isn't a gesture every browser opens tabs for, and some block them always.
 * The page never gets hold of the game's window (`opener`), as with
 * `noopener`, which would also hide whether it opened.
 */
export const openPage = (url: string): boolean => {
  try {
    const tab = window.open(url, '_blank')
    if (!tab) return false
    tab.opener = null
    return true
  } catch {
    // Firefox throws in a frame whose `sandbox` forbids popups.
    return false
  }
}
