import type { GradeBand } from '@/types/school'

export function gradeFor(percent: number, bands: GradeBand[]) {
  const sorted = [...bands].sort((a, b) => b.min - a.min)
  return sorted.find((b) => percent >= b.min) ?? sorted[sorted.length - 1]
}
