/**
 * Milliseconds of processor time `work` takes. Unlike a clock, it stands still while the machine is busy with
 * something else, so a limit on it judges the code and not the machine. It counts the whole process, which is right
 * as long as Vitest runs every test file in a process of its own (its default, the "forks" pool).
 */
export function processorMs(work: () => void): number {
  const before = process.cpuUsage();
  work();
  const { user, system } = process.cpuUsage(before);
  return (user + system) / 1_000;
}
