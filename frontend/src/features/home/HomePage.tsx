
import { toneFor } from '@/lib/tones'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  GraduationCap,
  Users,
  CalendarCheck,
  Wallet,
  ClipboardCheck,
  BarChart3,
  BookOpen,
  Bus,
  ShieldCheck,
  Menu,
  X,
  CheckCircle2,
  Sparkles,
  School,
  Building2,
  Clock3,
} from 'lucide-react'

const features = [
  {
    icon: Users,
    title: 'Student Management',
    description: 'Manage student admissions, profiles, records and academic information in one place.',
  },
  {
    icon: GraduationCap,
    title: 'Staff Management',
    description: 'Organize staff profiles, departments, responsibilities and employee information.',
  },
  {
    icon: CalendarCheck,
    title: 'Smart Attendance',
    description: 'Track daily attendance and monitor student and staff attendance records.',
  },
  {
    icon: Wallet,
    title: 'Fees Management',
    description: 'Manage fee structures, payments, receipts and outstanding balances.',
  },
  {
    icon: ClipboardCheck,
    title: 'Examination',
    description: 'Organize examinations, marks, assessments and student report cards.',
  },
  {
    icon: BarChart3,
    title: 'Reports & Analytics',
    description: 'Understand institutional performance with organized reports and insights.',
  },
  {
    icon: BookOpen,
    title: 'Academic Management',
    description: 'Organize classes, courses, subjects, academic years and timetables.',
  },
  {
    icon: Bus,
    title: 'Transport Management',
    description: 'Keep transport information and student travel arrangements organized.',
  },
]

const benefits = [
  'Centralized institutional information',
  'Organized academic operations',
  'Role-based access experience',
  'Simplified administrative workflows',
  'Accessible across devices',
  'Connected school operations',
]

export function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="min-h-screen overflow-hidden bg-page text-ink">

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-line/80 bg-header/90 backdrop-blur-xl">
        <nav className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">

          <Link to="/" onClick={closeMenu} className="flex items-center gap-3">
            <span className="gloss grid size-11 place-items-center rounded-xl text-white shadow-glow">
              <GraduationCap className="size-7" />
            </span>

            <span>
              <span className="block text-xl font-extrabold tracking-tight text-royal-deep">
                EDUCORE
              </span>
              <span className="block text-[10px] font-bold tracking-[0.24em] text-muted">
                EDUCATION ERP
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 lg:flex">
            <a href="#home" className="text-sm font-semibold text-royal-ink">Home</a>
            <a href="#features" className="text-sm font-medium text-muted transition hover:text-royal-ink">Features</a>
            <a href="#solutions" className="text-sm font-medium text-muted transition hover:text-royal-ink">Solutions</a>
            <a href="#about" className="text-sm font-medium text-muted transition hover:text-royal-ink">About</a>
            <a href="#contact" className="text-sm font-medium text-muted transition hover:text-royal-ink">Contact</a>
          </div>

          {/* Desktop authentication buttons */}
          <div className="hidden items-center gap-3 lg:flex">
            <Link
              to="/login"
              className="rounded-xl px-5 py-3 text-sm font-bold text-royal-ink transition hover:bg-sky-soft"
            >
              Sign in
            </Link>

            <Link
              to="/signup"
              className="gloss flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-card transition hover:-translate-y-0.5"
            >
              Get Started <ArrowRight className="size-4" />
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            className="grid size-10 place-items-center rounded-xl border border-line text-royal-ink lg:hidden"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </nav>

        {/* Mobile navigation */}
        {menuOpen && (
          <div className="border-t border-line bg-header px-5 py-5 shadow-card lg:hidden">
            <div className="mx-auto flex max-w-5xl flex-col gap-4">

              {[
                ['Home', '#home'],
                ['Features', '#features'],
                ['Solutions', '#solutions'],
                ['About', '#about'],
                ['Contact', '#contact'],
              ].map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  onClick={closeMenu}
                  className="text-sm font-semibold text-ink"
                >
                  {label}
                </a>
              ))}

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="rounded-xl border border-royal px-5 py-3 text-center text-sm font-bold text-royal-ink transition hover:bg-sky-soft"
                >
                  Sign in
                </Link>

                <Link
                  to="/signup"
                  onClick={closeMenu}
                  className="gloss rounded-xl px-5 py-3 text-center text-sm font-bold text-white"
                >
                  Get Started <ArrowRight className="ml-1 inline size-4" />
                </Link>
              </div>

            </div>
          </div>
        )}
      </header>

      <main>

        {/* Hero */}
        <section id="home" className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#e6eefc_0%,#eef2fa_100%)]">
          <div className="pointer-events-none absolute -right-40 -top-32 size-[520px] rounded-full bg-sky-deep/60 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-60 -left-40 size-[500px] rounded-full bg-blue-100/70 blur-3xl" />

          <div className="relative mx-auto grid max-w-[1440px] items-center gap-14 px-5 py-20 sm:px-8 md:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:px-12 lg:py-32">

            <div>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-royal/15 bg-white/80 px-4 py-2 shadow-card">
                <Sparkles className="size-4 text-royal-ink" />
                <span className="text-xs font-bold tracking-wide text-royal-ink">
                  SMARTER EDUCATION MANAGEMENT
                </span>
              </div>

              <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.12] tracking-tight text-royal-deep sm:text-5xl lg:text-6xl xl:text-7xl">
                One platform.
                <span className="mt-2 block text-royal-ink">
                  Every institution.
                </span>
                <span className="mt-2 block text-ink">
                  Smarter management.
                </span>
              </h1>

              <p className="mt-7 max-w-xl text-base leading-8 text-muted sm:text-lg">
                Bring your institution together with a unified education
                management platform. Organize academics, administration,
                students and everyday operations with EDUCORE ERP.
              </p>

              <div className="mt-9 flex flex-wrap gap-4">
                <Link
                  to="/login"
                  className="gloss inline-flex items-center gap-3 rounded-xl px-7 py-4 text-sm font-bold text-white shadow-glow transition hover:-translate-y-1"
                >
                  Explore EDUCORE <ArrowRight className="size-4" />
                </Link>

                <a
                  href="#features"
                  className="inline-flex items-center gap-2 rounded-xl border border-royal/20 bg-header px-7 py-4 text-sm font-bold text-royal-ink transition hover:border-royal hover:bg-sky-soft"
                >
                  Discover Features <ArrowUpRight className="size-4" />
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs font-semibold text-muted">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-success" />
                  Unified management
                </span>

                <span className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-success" />
                  Role-based access
                </span>

                <span className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-success" />
                  Responsive experience
                </span>
              </div>
            </div>

            {/* Dashboard visual */}
            <div className="relative mx-auto w-full max-w-[590px]">
              <div className="absolute -inset-5 rounded-[36px] bg-gradient-to-br from-blue-200/60 to-transparent blur-2xl" />

              <div className="relative rounded-[26px] border border-sky-deep bg-tint-primary p-3 shadow-[0_30px_90px_-25px_rgba(21,52,119,0.30)] sm:p-5">

                <div className="flex items-center justify-between border-b border-line pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="gloss grid size-9 place-items-center rounded-lg text-white">
                      <GraduationCap className="size-5" />
                    </span>

                    <div>
                      <p className="text-sm font-extrabold text-royal-deep">EDUCORE ERP</p>
                      <p className="text-[10px] text-muted">Institution overview</p>
                    </div>
                  </div>

                  <span className="rounded-full bg-green-50 px-3 py-1 text-[10px] font-bold text-success-ink">
                    Dashboard preview
                  </span>
                </div>

                <div className="py-5">
                  <p className="text-lg font-extrabold text-ink">Welcome back!</p>
                  <p className="mt-1 text-xs text-muted">Your institution at a glance</p>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    {[
                      { label: 'Students', value: '1,240', icon: Users },
                      { label: 'Staff', value: '86', icon: GraduationCap },
                      { label: 'Attendance', value: '94.8%', icon: CalendarCheck },
                      { label: 'Fee Records', value: '1,180', icon: Wallet },
                    ].map((item) => {
                      const Icon = item.icon

                      return (
                        <div
                          key={item.label}
                          className={`surface-tint tone-${toneFor(item.label)} rounded-2xl border p-4`}
                        >
                          <span className="grid size-9 place-items-center rounded-xl bg-[var(--tone-icon)] text-white shadow-sm">
                            <Icon className="size-4" />
                          </span>

                          <p className="mt-4 text-xl font-extrabold text-royal-deep">
                            {item.value}
                          </p>

                          <p className="mt-1 text-xs font-medium text-muted">
                            {item.label}
                          </p>
                        </div>
                      )
                    })}
                  </div>

                  <div className="mt-4 rounded-2xl border border-line p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-ink">Academic overview</p>
                      <span className="text-[10px] text-muted">Illustrative preview</span>
                    </div>

                    <div className="mt-5 flex h-24 items-end gap-3">
                      {[42, 65, 52, 82, 62, 95, 74, 88, 68, 100, 80, 92].map((height, index) => (
                        <div key={index} className="flex flex-1 items-end">
                          <div
                            className="w-full rounded-t-md bg-gradient-to-t from-royal to-royal-bright"
                            style={{ height: `${height}%` }}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="mt-2 flex justify-between text-[9px] text-muted">
                      <span>Jan</span>
                      <span>Mar</span>
                      <span>May</span>
                      <span>Jul</span>
                      <span>Sep</span>
                      <span>Dec</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="absolute -left-5 top-1/3 hidden items-center gap-3 rounded-2xl border border-[#dacdfa] bg-tint-teacher p-3 shadow-lift sm:flex">
                <span className="grid size-10 place-items-center rounded-xl bg-green-50 text-success-ink">
                  <ShieldCheck className="size-5" />
                </span>

                <div>
                  <p className="text-xs font-extrabold text-ink">Organized operations</p>
                  <p className="mt-1 text-[10px] text-muted">One connected platform</p>
                </div>
              </div>

              <div className="absolute -bottom-5 -right-2 hidden items-center gap-3 rounded-2xl border border-[#bfe6d5] bg-tint-attendance p-3 shadow-lift sm:flex">
                <span className="grid size-10 place-items-center rounded-xl bg-sky-soft text-royal-ink">
                  <Clock3 className="size-5" />
                </span>

                <div>
                  <p className="text-xs font-extrabold text-ink">Simplified workflows</p>
                  <p className="mt-1 text-[10px] text-muted">Designed for institutions</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="bg-page px-5 py-24 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[1440px]">

            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-extrabold tracking-[0.2em] text-royal-ink">
                EVERYTHING IN ONE PLACE
              </span>

              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-royal-deep sm:text-4xl">
                Powerful tools for everyday education
              </h2>

              <p className="mt-4 leading-7 text-muted">
                Bring important institutional workflows into one organized
                platform, designed to make everyday management easier.
              </p>
            </div>

            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => {
                const Icon = feature.icon

                return (
                  <div
                    key={feature.title}
                    className="group rounded-2xl border border-line p-6 [&:nth-child(6n+1)]:bg-tint-student [&:nth-child(6n+2)]:bg-tint-teacher [&:nth-child(6n+3)]:bg-tint-attendance [&:nth-child(6n+4)]:bg-tint-fees [&:nth-child(6n+5)]:bg-tint-admission [&:nth-child(6n)]:bg-tint-analytics shadow-card transition duration-300 hover:-translate-y-1 hover:border-royal/30 hover:shadow-lift"
                  >
                    <span className="gloss grid size-12 place-items-center rounded-xl text-white shadow-card transition group-hover:scale-105">
                      <Icon className="size-6" />
                    </span>

                    <p className="mt-6 text-base font-extrabold text-royal-deep">
                      {feature.title}
                    </p>

                    <p className="mt-3 text-sm leading-6 text-muted">
                      {feature.description}
                    </p>

                    <span className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-royal-ink">
                      Explore module <ArrowUpRight className="size-3.5" />
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Solutions */}
        <section id="solutions" className="bg-tint-secondary px-5 py-24 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[1440px]">

            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-extrabold tracking-[0.2em] text-royal-ink">
                BUILT FOR EDUCATION
              </span>

              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-royal-deep sm:text-4xl">
                One platform for different institutions
              </h2>

              <p className="mt-4 leading-7 text-muted">
                A unified management experience for educational institutions
                with different academic and administrative needs.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2">

              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-royal to-royal-deep p-8 text-white shadow-lift sm:p-10">
                <div className="absolute -right-12 -top-12 size-52 rounded-full border-[30px] border-white/10" />

                <School className="size-10" />

                <h3 className="mt-8 text-2xl font-extrabold">For Schools</h3>

                <p className="mt-4 max-w-md text-sm leading-7 text-white/80">
                  Organize student records, attendance, classes, examinations,
                  fees and everyday school administration.
                </p>

                <Link
                  to="/login"
                  className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-white hover:underline"
                >
                  Explore EDUCORE <ArrowRight className="size-4" />
                </Link>
              </div>

              <div className="relative overflow-hidden rounded-3xl border border-line bg-tint-secondary p-8 shadow-card sm:p-10">
                <div className="absolute -right-12 -top-12 size-52 rounded-full border-[30px] border-sky-soft" />

                <Building2 className="size-10 text-royal-ink" />

                <h3 className="mt-8 text-2xl font-extrabold text-royal-deep">
                  For School Leaders
                </h3>

                <p className="mt-4 max-w-md text-sm leading-7 text-muted">
                  Give principals and administrators one clear view of
                  academics, staff, attendance, fees and communication.
                </p>

                <Link
                  to="/login"
                  className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-royal-ink hover:underline"
                >
                  Explore EDUCORE <ArrowRight className="size-4" />
                </Link>
              </div>

            </div>
          </div>
        </section>

        {/* About and benefits */}
        <section id="about" className="bg-tint-attendance px-5 py-24 sm:px-8 lg:px-12">
          <div className="mx-auto grid max-w-[1280px] items-center gap-14 lg:grid-cols-2">

            <div>
              <span className="text-xs font-extrabold tracking-[0.2em] text-royal-ink">
                WHY EDUCORE ERP
              </span>

              <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-royal-deep sm:text-4xl">
                Less administrative complexity. More focus on education.
              </h2>

              <p className="mt-5 leading-8 text-muted">
                EDUCORE ERP brings institutional information and everyday
                workflows into a connected digital experience. Help your
                teams stay organized and access the information they need.
              </p>

              <Link
                to="/signup"
                className="gloss mt-8 inline-flex items-center gap-3 rounded-xl px-6 py-4 text-sm font-bold text-white shadow-glow transition hover:-translate-y-1"
              >
                Get started <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {benefits.map((benefit) => (
                <div
                  key={benefit}
                  className="flex items-start gap-3 rounded-2xl border border-line bg-tint-analytics p-5 shadow-card"
                >
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
                  <p className="text-sm font-bold leading-6 text-ink">
                    {benefit}
                  </p>
                </div>
              ))}
            </div>

          </div>
        </section>

        {/* Final CTA */}
        <section className="bg-tint-attendance px-5 pb-24 sm:px-8 lg:px-12">
          <div className="gloss-deep relative mx-auto max-w-[1440px] overflow-hidden rounded-[30px] px-7 py-16 text-center text-white shadow-lift sm:px-12 sm:py-20">

            <div className="pointer-events-none absolute -right-24 -top-32 size-80 rounded-full border-[45px] border-white/10" />
            <div className="pointer-events-none absolute -bottom-40 -left-20 size-80 rounded-full border-[45px] border-white/10" />

            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold">
                <Sparkles className="size-4" />
                YOUR INSTITUTION, CONNECTED
              </span>

              <h2 className="mx-auto mt-6 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">
                Ready to experience smarter education management?
              </h2>

              <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/75 sm:text-base">
                Explore the EDUCORE ERP platform and discover a more organized
                way to manage institutional operations.
              </p>

              <div className="mt-9 flex flex-wrap justify-center gap-4">
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-3 rounded-xl bg-white px-7 py-4 text-sm font-extrabold text-royal-deep shadow-card transition hover:-translate-y-1"
                >
                  Get Started <ArrowRight className="size-4" />
                </Link>

                <Link
                  to="/login"
                  className="inline-flex items-center gap-3 rounded-xl border border-white/40 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer
        id="contact"
        className="border-t border-line bg-sidebar px-5 pb-8 pt-14 sm:px-8 lg:px-12"
      >
        <div className="mx-auto grid max-w-[1440px] gap-10 sm:grid-cols-2 lg:grid-cols-4">

          <div className="sm:col-span-2">
            <Link to="/" className="flex items-center gap-3">
              <span className="gloss grid size-11 place-items-center rounded-xl text-white">
                <GraduationCap className="size-7" />
              </span>

              <span>
                <span className="block text-xl font-extrabold text-royal-deep">
                  EDUCORE
                </span>
                <span className="block text-[10px] font-bold tracking-[0.24em] text-muted">
                  EDUCATION ERP
                </span>
              </span>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-7 text-muted">
              A unified education management experience designed to help
              institutions organize their academic and administrative work.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-royal-deep">
              Explore
            </h3>

            <div className="mt-5 flex flex-col gap-3 text-sm text-muted">
              <a href="#home" className="hover:text-royal-ink">Home</a>
              <a href="#features" className="hover:text-royal-ink">Features</a>
              <a href="#solutions" className="hover:text-royal-ink">Solutions</a>
              <a href="#about" className="hover:text-royal-ink">About EDUCORE</a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-royal-deep">
              Account
            </h3>

            <div className="mt-5 flex flex-col gap-3 text-sm text-muted">
              <Link to="/login" className="hover:text-royal-ink">
                Sign in
              </Link>

              <Link to="/signup" className="hover:text-royal-ink">
                Create an account
              </Link>

              <Link to="/forgot-password" className="hover:text-royal-ink">
                Forgot password
              </Link>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-[1440px] flex-col justify-between gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} EDUCORE ERP. All rights reserved.</p>
          <p>Designed for smarter education management.</p>
        </div>
      </footer>
    </div>
  )
}
