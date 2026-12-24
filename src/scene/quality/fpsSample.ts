/**
 * One FPS sample per page (CP33 beacons): ignores the first `warmup` seconds (shader
 * compiles, texture uploads), then averages frames over `window` seconds and reports
 * once. Pure: fed frame times by the guard's frame loop.
 */
export class FpsSample {
  private warm = 0;
  private time = 0;
  private frames = 0;
  private done = false;

  constructor(
    private readonly warmup = 2,
    private readonly window = 10,
  ) {}

  /** Returns the average FPS once, when the window is full; null otherwise. */
  push(dt: number): number | null {
    if (this.done || dt <= 0 || dt > 1) return null; // tab switches, debugger pauses
    if (this.warm < this.warmup) {
      this.warm += dt;
      return null;
    }
    this.time += dt;
    this.frames += 1;
    if (this.time < this.window) return null;
    this.done = true;
    return this.frames / this.time;
  }
}
