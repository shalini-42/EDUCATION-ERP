import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const axis = { tickLine: false, axisLine: false, tick: { fill: '#5B6B82', fontSize: 12 } } as const
const tip = { contentStyle: { borderRadius: 12, border: '1px solid #E5EAF3', boxShadow: '0 8px 24px -8px rgb(21 52 119 / 0.2)', fontSize: 12 } }
const grid = <CartesianGrid vertical={false} stroke="#E5EAF3" strokeDasharray="3 3" />

export function EnrollmentChart({ data }: { data: { month: string; students: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <AreaChart data={data} margin={{ left: -12, right: 8 }}>
        <defs><linearGradient id="enr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5B83FF" stopOpacity={0.35} /><stop offset="100%" stopColor="#5B83FF" stopOpacity={0} /></linearGradient></defs>
        {grid}<XAxis dataKey="month" {...axis} /><YAxis domain={[0, 'auto']} {...axis} /><Tooltip {...tip} />
        <Area type="monotone" dataKey="students" name="Students" stroke="#315EFB" strokeWidth={2.5} fill="url(#enr)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function AttendanceChart({ data }: { data: { day: string; present: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ left: -12, right: 8 }}>
        {grid}<XAxis dataKey="day" {...axis} /><YAxis domain={[80, 100]} unit="%" {...axis} /><Tooltip {...tip} />
        <Line type="monotone" dataKey="present" name="Present" stroke="#16A36A" strokeWidth={2.5} dot={{ r: 3.5, fill: '#fff', strokeWidth: 2 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function FeeChart({ data }: { data: { month: string; collected: number; pending: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ left: -12, right: 8 }} barGap={4}>
        {grid}<XAxis dataKey="month" {...axis} /><YAxis unit="L" {...axis} /><Tooltip {...tip} formatter={(v) => `₹${v} lakh`} />
        <Bar dataKey="collected" name="Collected" fill="#315EFB" radius={[6, 6, 0, 0]} />
        {data.some((d) => d.pending > 0) && <Bar dataKey="pending" name="Pending" fill="#DCE8FF" radius={[6, 6, 0, 0]} />}
      </BarChart>
    </ResponsiveContainer>
  )
}

const shades = ['#153477', '#315EFB', '#5B83FF', '#7EA6F2', '#B4CBF7', '#DCE8FF']
export function DistributionChart({ data }: { data: { band: string; students: number }[] }) {
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie data={data} dataKey="students" nameKey="band" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">
            {data.map((d, i) => <Cell key={d.band} fill={shades[i]} />)}
          </Pie>
          <Tooltip {...tip} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="grid w-full grid-cols-2 gap-x-4 gap-y-2 text-xs sm:w-auto sm:grid-cols-1">
        {data.map((d, i) => (
          <li key={d.band} className="flex items-center gap-2 text-muted">
            <span className="size-2.5 rounded-full" style={{ background: shades[i] }} />Class {d.band}<span className="ml-auto font-semibold text-ink">{d.students}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
