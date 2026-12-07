import type { AcademicYear, Admission, AdmissionStatus, Parent, SchoolClass, Student, Subject, Teacher } from '@/types/school'

export const teachers: Teacher[] = [
  'Meera Joshi', 'Rahul Verma', 'Sunita Pawar', 'Imran Sheikh', 'Deepa Nambiar', 'Arvind Kale', 'Neha Thakur', 'Faisal Khan', 'Lata Gokhale', 'Prakash Mehta',
].map((name, i) => ({ id: `t${i + 1}`, name }))

const classNames = ['Nursery', 'LKG', 'UKG', ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)]
export const seedClasses = (): SchoolClass[] =>
  classNames.map((name, i) => ({
    id: `c${i + 1}`, name, order: i + 1,
    sections: (i < 10 ? ['A', 'B'] : ['A']).map((s, j) => ({ id: `c${i + 1}${s.toLowerCase()}`, name: s, capacity: 40, teacherId: teachers[(i * 2 + j) % teachers.length].id })),
  }))

const firstM = ['Aarav', 'Vihaan', 'Arjun', 'Kabir', 'Ishaan', 'Reyansh', 'Advait', 'Rohan', 'Yash', 'Atharv', 'Shaurya', 'Dev']
const firstF = ['Ananya', 'Diya', 'Saanvi', 'Myra', 'Aadhya', 'Kiara', 'Isha', 'Riya', 'Navya', 'Pooja', 'Tanvi', 'Sara']
const lasts = ['Patil', 'Kulkarni', 'Deshmukh', 'Sharma', 'Gupta', 'Iyer', 'Khan', 'Singh', 'Joshi', 'Menon', 'Bhosale', 'Shah']
const fathers = ['Sanjay', 'Rajesh', 'Anil', 'Vinod', 'Suresh', 'Mahesh', 'Amit', 'Dinesh', 'Nitin', 'Ramesh', 'Sachin', 'Manoj']
const occupations = ['Engineer', 'Shopkeeper', 'Doctor', 'Accountant', 'Teacher', 'Government employee', 'Business owner', 'Software developer']
const gradeName = (classNumber: number) => classNames[Math.max(classNumber - 1, 0)]
const pad = (n: number) => String(n).padStart(2, '0')

export const seedParents = (): Parent[] =>
  Array.from({ length: 24 }, (_, i) => ({
    id: `p${i + 1}`,
    name: `${fathers[i % 12]} ${lasts[(i * 5) % 12]}`,
    relation: i % 5 === 4 ? 'Guardian' : 'Father',
    phone: `98${pad(20 + i)}${String(300000 + i * 3719).slice(0, 6)}`,
    email: `${fathers[i % 12].toLowerCase()}.${lasts[(i * 5) % 12].toLowerCase()}${i}@example.com`,
    occupation: occupations[i % occupations.length],
    address: `${12 + i}, Shivaji Nagar, Pune`,
  }))

export const seedStudents = (): Student[] =>
  Array.from({ length: 48 }, (_, i) => {
    const female = i % 2 === 1
    const classIdx = 3 + (i % 10) // Class 1..10
    const cls = classIdx + 1
    const parent = seedParents()[i % 24]
    return {
      id: `s${i + 1}`,
      admissionNo: `SVM/2026/${String(1001 + i)}`,
      name: `${(female ? firstF : firstM)[i % 12]} ${parent.name.split(' ')[1]}`,
      gender: female ? 'Female' : 'Male',
      dob: `${2026 - (classIdx + 2)}-${pad((i % 12) + 1)}-${pad((i % 27) + 1)}`,
      classId: `c${cls}`,
      sectionId: `c${cls}${i % 3 === 0 && cls <= 10 ? 'b' : 'a'}`,
      rollNo: Math.floor(i / 10) + (i % 10) + 1,
      status: i === 11 ? 'Transferred' : i === 23 ? 'Inactive' : 'Active',
      parentIds: i % 7 === 0 ? [parent.id, seedParents()[(i + 1) % 24].id] : [parent.id],
      phone: parent.phone,
      address: parent.address,
      city: 'Pune',
      pincode: '411005',
      documents: i % 4 === 0 ? [{ name: 'Birth certificate.pdf', size: 245000 }] : [],
      admittedOn: `${2018 + Math.floor(Math.sqrt((i * 7) % 64))}-06-${pad((i % 20) + 1)}`,
      academicHistory: [
        { year: '2025-26', className: gradeName(cls - 1), result: `${70 + ((i * 7) % 28)}%, Promoted` },
        { year: '2024-25', className: gradeName(cls - 2), result: `${68 + ((i * 5) % 30)}%, Promoted` },
      ],
    }
  })

const statuses: AdmissionStatus[] = ['New', 'Under Review', 'Approved', 'Rejected', 'Enrolled']
export const seedAdmissions = (): Admission[] =>
  Array.from({ length: 16 }, (_, i) => ({
    id: `a${i + 1}`,
    kind: i % 4 === 0 ? 'Enquiry' : 'Application',
    applicantName: `${(i % 2 ? firstF : firstM)[(i * 3) % 12]} ${lasts[(i * 7) % 12]}`,
    gender: i % 2 ? 'Female' : 'Male',
    dob: `${2020 - (i % 8)}-0${(i % 9) + 1}-1${i % 9}`,
    classApplied: classNames[(i * 2) % 12],
    guardianName: `${fathers[(i * 5) % 12]} ${lasts[(i * 7) % 12]}`,
    phone: `97${pad(30 + i)}${String(410000 + i * 2713).slice(0, 6)}`,
    email: `guardian${i + 1}@example.com`,
    status: statuses[i % 5],
    appliedOn: `2026-11-${pad(28 - i)}`,
    notes: i % 3 === 0 ? 'Sibling already studying at the school.' : '',
    documents: i % 2 === 0 ? [{ name: 'Birth certificate.pdf', size: 210000 }] : [],
  }))

export const seedSubjects = (): Subject[] => {
  const rows: [string, string, Subject['category'], number[], number][] = [
    ['English', 'ENG', 'Language', [4, 14], 1], ['Hindi', 'HIN', 'Language', [4, 12], 3], ['Marathi', 'MAR', 'Language', [4, 10], 9],
    ['Mathematics', 'MAT', 'Core', [4, 14], 2], ['Science', 'SCI', 'Core', [4, 10], 4], ['Social Studies', 'SST', 'Core', [4, 10], 5],
    ['Physics', 'PHY', 'Core', [11, 14], 6], ['Chemistry', 'CHE', 'Core', [11, 14], 7], ['Computer Science', 'CSC', 'Elective', [6, 14], 8],
    ['Physical Education', 'PED', 'Co-curricular', [4, 14], 10], ['Art & Craft', 'ART', 'Co-curricular', [4, 8], 5],
  ]
  return rows.map(([name, code, category, [from, to], t], i) => ({
    id: `sub${i + 1}`, name, code, category,
    classIds: Array.from({ length: to - from + 1 }, (_, k) => `c${from + k}`),
    teacherId: `t${t}`,
  }))
}

export const seedYears = (): AcademicYear[] => [
  { id: 'y3', label: '2026-27', startDate: '2026-06-10', endDate: '2027-04-15', current: true },
  { id: 'y2', label: '2025-26', startDate: '2025-06-09', endDate: '2026-04-15', current: false },
  { id: 'y1', label: '2024-25', startDate: '2024-06-10', endDate: '2025-04-15', current: false },
]
