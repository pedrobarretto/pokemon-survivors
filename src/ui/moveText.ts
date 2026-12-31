/**
 * A manual move's description without its opening words ("Press Shift…:",
 * "Manual:"), for an Arena match: the kit there has its own buttons, and the
 * basic attack (Tepig's Flame Charge) fires on its own.
 */
export const withoutLead = (text: string) => {
  const rest = text.replace(/^[^:：]*[:：]\s*/, '')
  return rest.charAt(0).toUpperCase() + rest.slice(1)
}
