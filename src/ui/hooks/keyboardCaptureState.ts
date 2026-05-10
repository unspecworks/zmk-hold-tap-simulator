/**
 * Module-level set of currently-held keycodes. Lives outside the effect so
 * external code (simStore.applyConfig / reset) can clear it when the runtime
 * is rebuilt — otherwise the next key_up the user delivers is fed to a runtime
 * that never saw the matching key_down, and the old hold-tap state appears
 * stuck.
 */
export const heldDown = new Set<string>();

export function resetKeyboardCapture(): void {
  heldDown.clear();
}
