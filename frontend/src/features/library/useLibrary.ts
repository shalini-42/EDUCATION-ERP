import { useMemo } from 'react'
import { useBooks, useIssues, useLibraryCategories, useStaff, useStudents } from '@/hooks/useSchoolData'
import type { BookIssue } from '@/types/school'

export function useLibrary() {
  const { records: books } = useBooks()
  const { records: issues } = useIssues()
  const { records: categories } = useLibraryCategories()
  const { records: students } = useStudents()
  const { records: staff } = useStaff()
  const available = useMemo(() => {
    const out = new Map<string, number>()
    books.forEach((b) => out.set(b.id, b.copies - issues.filter((i) => i.bookId === b.id && !i.returnedOn).length))
    return out
  }, [books, issues])
  const bookTitle = (id: string) => books.find((b) => b.id === id)?.title ?? 'Removed book'
  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Uncategorised'
  const memberName = (i: Pick<BookIssue, 'memberType' | 'memberId'>) => (i.memberType === 'Student' ? students : staff).find((m) => m.id === i.memberId)?.name ?? 'Former member'
  return { books, issues, categories, students, staff, available, bookTitle, categoryName, memberName }
}
