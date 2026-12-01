/** Stateless progression, reusable for any Animator. No loading in the game loop. */
export class AnimationSystem {
  update(animator, deltaTime) {
    if (!Number.isFinite(deltaTime) || deltaTime < 0) throw new Error("Animation deltaTime must be finite seconds >= 0.");
    animator.elapsed = (animator.elapsed + deltaTime) % animator.cycleDuration;
    // Snap floating point cycle boundaries for consistent results across refresh rates.
    if (animator.cycleDuration - animator.elapsed < 1e-10) animator.elapsed = 0;
    let remaining = animator.elapsed;
    let index = 0;
    while (index < animator.frames.length - 1 && remaining + 1e-10 >= animator.durations[index]) {
      remaining -= animator.durations[index++];
    }
    animator.frameIndex = index;
  }
}
