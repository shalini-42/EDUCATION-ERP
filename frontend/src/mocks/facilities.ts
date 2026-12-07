import { addDays, format, subDays } from 'date-fns'
import { seedParents, seedStudents } from '@/mocks/school'
import type { Announcement, Book, BookIssue, CertificateRecord, Driver, Hostel, HostelAllocation, HostelRoom, LibraryCategory, SchoolMessage, TransportAllocation, TransportRoute, Vehicle } from '@/types/school'

const iso = (d: Date) => format(d, 'yyyy-MM-dd')
const pad = (n: number) => String(n).padStart(2, '0')

export const seedLibraryCategories = (): LibraryCategory[] =>
  ['Fiction', 'Science', 'Mathematics', 'History and Geography', 'Reference', 'Biography', 'Hindi and Marathi', 'Children’s'].map((name, i) => ({ id: `lc${i + 1}`, name }))

const titles: [string, string, number][] = [
  ['Wings of Fire', 'A. P. J. Abdul Kalam', 6], ['The Discovery of India', 'Jawaharlal Nehru', 4], ['Malgudi Days', 'R. K. Narayan', 1], ['Swami and Friends', 'R. K. Narayan', 1],
  ['Gitanjali', 'Rabindranath Tagore', 1], ['Panchatantra Stories', 'Vishnu Sharma', 8], ['Tales of Birbal', 'Anant Pai', 8], ['The Jungle Book', 'Rudyard Kipling', 1],
  ['Concepts of Physics, Vol. 1', 'H. C. Verma', 2], ['Concepts of Physics, Vol. 2', 'H. C. Verma', 2], ['Organic Chemistry Basics', 'Morrison and Boyd', 2], ['A Brief History of Time', 'Stephen Hawking', 2],
  ['Mathematics Class 10', 'NCERT', 3], ['Mathematics Class 9', 'NCERT', 3], ['Quick Maths Tricks', 'Shakuntala Devi', 3], ['Puzzles to Puzzle You', 'Shakuntala Devi', 3],
  ['India After Gandhi', 'Ramachandra Guha', 4], ['Atlas of the World', 'Oxford', 4], ['Our Past, Class 7', 'NCERT', 4], ['Discovery of Ancient India', 'R. S. Sharma', 4],
  ['Oxford English Dictionary', 'Oxford', 5], ['Encyclopaedia of Science', 'DK', 5], ['General Knowledge Digest', 'Manorama', 5], ['Hindi Shabdkosh', 'Rajpal', 5],
  ['Autobiography of a Yogi', 'Paramahansa Yogananda', 6], ['My Experiments with Truth', 'M. K. Gandhi', 6], ['Playing It My Way', 'Sachin Tendulkar', 6], ['I Am Malala', 'Malala Yousafzai', 6],
  ['Godaan', 'Premchand', 7], ['Gaban', 'Premchand', 7], ['Shyamchi Aai', 'Sane Guruji', 7], ['Batatyachi Chal', 'P. L. Deshpande', 7],
  ['Harry Potter and the Philosopher’s Stone', 'J. K. Rowling', 1], ['Charlotte’s Web', 'E. B. White', 8], ['Matilda', 'Roald Dahl', 8], ['The Adventures of Tom Sawyer', 'Mark Twain', 1],
  ['Gulliver’s Travels', 'Jonathan Swift', 1], ['Treasure Island', 'R. L. Stevenson', 1], ['Computer Science with Python', 'Sumita Arora', 2], ['Introduction to Robotics', 'Saeed Niku', 2],
]
export const seedBooks = (): Book[] => titles.map(([title, author, cat], i) => ({ id: `b${i + 1}`, accessionNo: `LIB-${1000 + i + 1}`, title, author, categoryId: `lc${cat}`, isbn: `978-81-${pad(10 + (i % 80))}${1000 + i * 7}`, copies: 2 + (i % 4), shelf: `${String.fromCharCode(65 + (cat - 1))}-${1 + (i % 6)}` }))

export const seedIssues = (): BookIssue[] => {
  const now = new Date()
  const out: BookIssue[] = []
  for (let i = 0; i < 28; i++) {
    const issuedAgo = [2, 5, 9, 14, 18, 24, 31, 40][i % 8]
    const issuedOn = subDays(now, issuedAgo)
    const due = addDays(issuedOn, 14)
    const returned = i % 3 === 0 && issuedAgo > 14 ? addDays(issuedOn, 10 + (i % 5)) : undefined
    const staff = i % 9 === 8
    out.push({ id: `bi${i + 1}`, bookId: `b${1 + ((i * 3) % titles.length)}`, memberType: staff ? 'Staff' : 'Student', memberId: staff ? `t${1 + (i % 10)}` : `s${1 + ((i * 3) % 48)}`, issuedOn: iso(issuedOn), dueDate: iso(due), returnedOn: returned ? iso(returned) : undefined, fine: 0 })
  }
  return out
}

export const seedVehicles = (): Vehicle[] => {
  const now = new Date()
  return Array.from({ length: 6 }, (_, i) => ({ id: `v${i + 1}`, regNo: `MH 12 AB ${4100 + i * 37}`, type: i % 3 === 2 ? 'Van' : 'Bus', capacity: i % 3 === 2 ? 12 : 40, driverId: `d${i + 1}`, status: i === 5 ? 'Maintenance' : 'Active', insuranceExpiry: iso(addDays(now, [200, 20, 340, 90, -10, 150][i])), fitnessExpiry: iso(addDays(now, [120, 260, 15, 300, 180, 60][i])) }))
}
export const seedDrivers = (): Driver[] => {
  const now = new Date()
  return ['Sanjay Gaikwad', 'Ramesh Yadav', 'Kiran Shinde', 'Bhaskar Naik', 'Imtiyaz Sayyed', 'Dattatray Mane'].map((name, i) => ({ id: `d${i + 1}`, name, phone: `98${pad(60 + i)}${String(120000 + i * 8123).slice(0, 6)}`, licenseNo: `MH12 2019${String(300000 + i * 4411).slice(0, 7)}`, licenseExpiry: iso(addDays(now, [400, 700, 25, 900, 500, 320][i])) }))
}
export const seedRoutes = (): TransportRoute[] => {
  const defs: [string, string[]][] = [
    ['Route 1: Kothrud', ['Karve Statue', 'Paud Road', 'Kothrud Depot', 'Warje Naka']], ['Route 2: Baner', ['Baner Gaon', 'Balewadi Phata', 'Pashan Circle', 'Aundh Chowk']],
    ['Route 3: Shivajinagar', ['Deccan', 'Shivajinagar Station', 'Model Colony', 'University Gate']], ['Route 4: Hadapsar', ['Magarpatta', 'Hadapsar Gadital', 'Fatima Nagar', 'Camp']], ['Route 5: Wakad', ['Wakad Chowk', 'Hinjewadi Phase 1', 'Pimple Saudagar', 'Sangvi']],
  ]
  return defs.map(([name, stops], i) => ({ id: `r${i + 1}`, name, vehicleId: `v${i + 1}`, monthlyFee: 900 + i * 100, stops: stops.map((s, k) => ({ id: `r${i + 1}s${k + 1}`, name: s, pickupTime: `${6 + Math.floor((k * 12 + 30) / 60)}:${pad((k * 12 + 30) % 60)} AM` })) }))
}
/** Students who carry the transport fee in the fee seed (every 4th) get a seat. */
export const seedTransportAllocations = (): TransportAllocation[] =>
  seedStudents().filter((_, i) => i % 4 === 0).map((s, k) => { const r = seedRoutes()[k % 5]; return { id: `ta${k + 1}`, studentId: s.id, routeId: r.id, stopId: r.stops[k % 4].id } })

export const seedHostels = (): Hostel[] => [
  { id: 'h1', name: 'Shivaji Boys Hostel', type: 'Boys', warden: 'Prakash Mehta', monthlyFee: 4500, messFee: 3000 },
  { id: 'h2', name: 'Savitribai Girls Hostel', type: 'Girls', warden: 'Lata Gokhale', monthlyFee: 4500, messFee: 3000 },
]
export const seedHostelRooms = (): HostelRoom[] => seedHostels().flatMap((h, hi) => Array.from({ length: 5 }, (_, i) => ({ id: `${h.id}r${i + 1}`, hostelId: h.id, roomNo: `${hi + 1}0${i + 1}`, floor: i < 3 ? 1 : 2, capacity: i % 2 === 0 ? 3 : 2 })))
export const seedHostelAllocations = (): HostelAllocation[] => {
  const rooms = seedHostelRooms()
  const residents = seedStudents().filter((s) => ['c11', 'c12', 'c13'].includes(s.classId) && s.status === 'Active')
  const fill: Record<string, number> = {}
  const out: HostelAllocation[] = []
  residents.forEach((s) => {
    const hostelId = s.gender === 'Female' ? 'h2' : 'h1'
    const room = rooms.filter((r) => r.hostelId === hostelId).find((r) => (fill[r.id] ?? 0) < r.capacity)
    if (!room) return
    fill[room.id] = (fill[room.id] ?? 0) + 1
    out.push({ id: `ha${out.length + 1}`, studentId: s.id, roomId: room.id, joinedOn: '2026-06-12' })
  })
  return out
}

export const seedCertificates = (): CertificateRecord[] => [
  { id: 'cr1', certNo: 'BON/2026/001', type: 'Bonafide', studentId: 's1', issuedOn: iso(subDays(new Date(), 12)), purpose: 'Opening a bank account', conduct: '', customTitle: '', customBody: '', issuedBy: 'Anita Kulkarni' },
  { id: 'cr2', certNo: 'CHR/2026/001', type: 'Character', studentId: 's2', issuedOn: iso(subDays(new Date(), 6)), purpose: 'Scholarship application', conduct: 'Good', customTitle: '', customBody: '', issuedBy: 'Anita Kulkarni' },
  { id: 'cr3', certNo: 'STU/2026/001', type: 'Study', studentId: 's3', issuedOn: iso(subDays(new Date(), 2)), purpose: 'Passport application', conduct: '', customTitle: '', customBody: '', issuedBy: 'Anita Kulkarni' },
]

export const seedAnnouncements = (): Announcement[] => {
  const now = new Date()
  const rows: [string, string, Announcement['kind'], Announcement['audience'], number, number | null, boolean][] = [
    ['Winter school timings', 'From Monday, school hours are 8:30 AM to 2:45 PM until further notice.', 'Circular', 'All', -3, null, true],
    ['Unit Test 2 schedule published', 'The Unit Test 2 timetable is available under Examinations. Please prepare accordingly.', 'Notice', 'Students', -2, null, false],
    ['Parent–teacher meeting', 'The meeting is on Saturday from 9:00 AM to 12:30 PM. Please carry the student diary.', 'Event', 'Parents', -1, 6, true],
    ['Term 2 fee reminder', 'Installment 2 is due. Fees can be paid at the school counter.', 'Notice', 'Parents', -4, null, false],
    ['Staff meeting on assessment', 'All teachers to attend in the staff room after school.', 'Notice', 'Teachers', -1, 2, false],
    ['Annual Day rehearsals', 'Rehearsals begin next week for the participating classes.', 'Event', 'All', 0, 14, false],
    ['Library week', 'Book exchange and reading contests during library week.', 'Event', 'Students', -5, 9, false],
  ]
  return rows.map(([title, body, kind, audience, off, ev, pinned], i) => ({ id: `an${i + 1}`, title, body, kind, audience, date: iso(addDays(now, off)), eventDate: ev === null ? undefined : iso(addDays(now, ev)), pinned, author: 'Anita Kulkarni' }))
}
export const seedMessages = (): SchoolMessage[] => [
  { id: 'ms1', subject: 'Aarav’s progress in Mathematics', body: 'Aarav has shown good improvement this term. Please encourage regular practice.', toGroup: 'Parents', toLabel: 'Sanjay Patil', recipientIds: ['p1'], sentAt: iso(subDays(new Date(), 3)), author: 'Meera Joshi' },
  { id: 'ms2', subject: 'Reminder: submit marks', body: 'Please submit Unit Test 2 marks within two days of the exam.', toGroup: 'Teachers', toLabel: 'All teachers', recipientIds: ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 't10'], sentAt: iso(subDays(new Date(), 1)), author: 'Dr. Suresh Iyer' },
  { id: 'ms3', subject: 'Bring sports kit on Friday', body: 'Students of Class 6 should bring their sports kit on Friday.', toGroup: 'Parents', toLabel: 'Parents of Class 6', recipientIds: seedParents().slice(0, 4).map((p) => p.id), sentAt: iso(subDays(new Date(), 2)), author: 'Meera Joshi' },
]
