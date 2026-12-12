import { cn } from '@/lib/utils'

/** 'white' is the default (tables, receipts). 'accent' follows the module accent set on <main>. */
export type Tone = 'white' | 'accent' | 'primary' | 'lavender' | 'mint' | 'peach' | 'aqua' | 'indigo' | 'teal' | 'blue' | 'purple' | 'green' | 'orange' | 'pink' | 'cyan' | 'yellow' | 'gray'

export function toneClass(tone: Tone): string {
  if (tone === 'white') return ''
  return cn('surface-tint', tone !== 'accent' && `tone-${tone}`)
}

const rules: [RegExp, Tone][] = [
  [/pending|overdue|due|unpaid|outstanding|absent|rejected|expired|fine/i, 'pink'],
  [/fee|revenue|collect|paid|payroll|salary|net pay|mrr|arr|amount|income/i, 'orange'],
  [/attend|present/i, 'cyan'],
  [/late|leave/i, 'cyan'],
  [/teacher|staff|employee|faculty|parent|guardian|user/i, 'purple'],
  [/exam|result|grade|certificate/i, 'indigo'],
  [/class|section|subject|book|title|librar|room|vehicle|route|driver|hostel|pass|homework/i, 'green'],
  [/student|admission|enrol|institution|school|plan/i, 'blue'],
]
const cycle: Tone[] = ['blue', 'purple', 'green', 'orange', 'cyan', 'yellow']

/** Same label always gets the same colour: first by meaning, otherwise by a stable hash. */
export function toneFor(label: string): Tone {
  const hit = rules.find(([re]) => re.test(label))
  if (hit) return hit[1]
  let h = 0
  for (const c of label) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return cycle[h % cycle.length]
}
