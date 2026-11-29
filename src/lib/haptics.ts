import type { Verdict } from "@/lib/scan/types";

export function triggerHaptic(pattern: number | number[] = 25): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Vibration can be blocked by browser policy
  }
}

export function vibrateForVerdict(verdict: Verdict): void {
  if (verdict === "high_risk") {
    triggerHaptic([160, 70, 160]);
    return;
  }
  if (verdict === "suspicious") {
    triggerHaptic([80, 50, 50]);
    return;
  }
  if (verdict === "no_indicators") {
    triggerHaptic(30);
    return;
  }
  triggerHaptic(20);
}
