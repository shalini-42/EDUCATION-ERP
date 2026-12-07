import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { ExportButton, FilterDropdown, SearchInput, Toolbar } from '@/components/common/Controls'
import { useToast } from '@/components/common/Toast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { FormField, SelectField } from '@/components/ui/Input'
import { Modal } from '@/components/dialogs/Modal'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable, type Column } from '@/components/tables/DataTable'
import { downloadCsv } from '@/lib/csv'
import { useBooks, useLibraryCategories } from '@/hooks/useSchoolData'
import type { Book } from '@/types/school'
import { useLibrary } from './useLibrary'

const schema = z.object({
  title: z.string().trim().min(2, 'Enter the title'),
  author: z.string().trim().min(2, 'Enter the author'),
  categoryId: z.string().min(1, 'Choose a category'),
  isbn: z.string().trim().min(5, 'Enter the ISBN or reference number'),
  copies: z.string().regex(/^[1-9]\d{0,2}$/, 'Enter the number of copies (1 or more)'),
  shelf: z.string().trim().min(1, 'Enter the shelf'),
})
type Values = z.infer<typeof schema>

export function CatalogTab() {
  const toast = useToast()
  const { books, issues, categories, available, categoryName } = useLibrary()
  const { create, update, remove } = useBooks()
  const cats = useLibraryCategories()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [editing, setEditing] = useState<Book | 'new' | null>(null)
  const [del, setDel] = useState<Book | null>(null)
  const [catOpen, setCatOpen] = useState(false)
  const [newCat, setNewCat] = useState('')
  const [catError, setCatError] = useState('')
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema) })
  useEffect(() => { if (editing) { const b = editing === 'new' ? null : editing; reset({ title: b?.title ?? '', author: b?.author ?? '', categoryId: b?.categoryId ?? '', isbn: b?.isbn ?? '', copies: String(b?.copies ?? 1), shelf: b?.shelf ?? '' }) } }, [editing, reset])

  const rows = useMemo(() => books.filter((b) => (!cat || b.categoryId === cat) && (!q || `${b.title} ${b.author} ${b.accessionNo}`.toLowerCase().includes(q.toLowerCase()))), [books, q, cat])
  const submit = handleSubmit((v) => {
    const issuedNow = editing && editing !== 'new' ? issues.filter((i) => i.bookId === editing.id && !i.returnedOn).length : 0
    if (Number(v.copies) < issuedNow) return toast.error(`${issuedNow} copies are currently issued, so total copies cannot be lower.`)
    const data = { ...v, copies: Number(v.copies) }
    if (editing === 'new') create.mutate({ ...data, accessionNo: `LIB-${1001 + books.length}` }, { onSuccess: () => toast.success('Book added to the catalog') })
    else if (editing) update.mutate({ id: editing.id, patch: data }, { onSuccess: () => toast.success('Book updated') })
    setEditing(null)
  })
  const tryDelete = (b: Book) => (issues.some((i) => i.bookId === b.id && !i.returnedOn) ? toast.error('This book has copies on loan. Return them before deleting it.') : setDel(b))
  const columns: Column<Book>[] = [
    { key: 't', header: 'Book', sortValue: (b) => b.title, render: (b) => <div><p className="font-semibold">{b.title}</p><p className="text-xs text-muted">{b.author} · {b.accessionNo}</p></div> },
    { key: 'c', header: 'Category', sortValue: (b) => categoryName(b.categoryId), render: (b) => categoryName(b.categoryId) },
    { key: 's', header: 'Shelf', render: (b) => b.shelf },
    { key: 'a', header: 'Available', sortValue: (b) => available.get(b.id) ?? 0, render: (b) => { const n = available.get(b.id) ?? 0; return <StatusBadge tone={n === 0 ? 'danger' : n === 1 ? 'warning' : 'success'}>{n} of {b.copies}</StatusBadge> } },
    { key: 'x', header: '', className: 'w-24 text-right', render: (b) => <div className="flex justify-end gap-1"><Button size="icon" variant="ghost" aria-label={`Edit ${b.title}`} onClick={() => setEditing(b)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${b.title}`} onClick={() => tryDelete(b)}><Trash2 className="size-4 text-danger-ink" /></Button></div> },
  ]
  const addCat = () => {
    const name = newCat.trim()
    if (name.length < 3) return setCatError('Enter a category name of at least 3 characters.')
    if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) return setCatError('That category already exists.')
    cats.create.mutate({ name }, { onSuccess: () => toast.success('Category added') }); setNewCat(''); setCatError('')
  }
  return (
    <Card>
      <Toolbar>
        <SearchInput value={q} onChange={setQ} placeholder="Search title, author or accession no." />
        <FilterDropdown label="Category" value={cat} onChange={setCat} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
        <div className="ml-auto flex flex-wrap gap-2">
          <ExportButton disabled={!rows.length} onClick={() => downloadCsv('library-catalog.csv', rows.map((b) => ({ Accession: b.accessionNo, Title: b.title, Author: b.author, Category: categoryName(b.categoryId), Shelf: b.shelf, Copies: b.copies, Available: available.get(b.id) ?? 0 })))} />
          <Button variant="secondary" onClick={() => setCatOpen(true)}><Tags className="size-4" /> Categories</Button>
          <Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add book</Button>
        </div>
      </Toolbar>
      <DataTable caption="Book catalog" rows={rows} columns={columns} emptyTitle="No books found" />
      <Modal open={!!editing} onClose={() => setEditing(null)} size="md" title={editing === 'new' ? 'Add book' : 'Edit book'} footer={<><Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={submit}>Save</Button></>}>
        <form noValidate onSubmit={(e) => { e.preventDefault(); submit() }} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><FormField label="Title" error={errors.title?.message} {...register('title')} /></div>
          <FormField label="Author" error={errors.author?.message} {...register('author')} />
          <SelectField label="Category" placeholder="Choose" error={errors.categoryId?.message} options={categories.map((c) => ({ value: c.id, label: c.name }))} {...register('categoryId')} />
          <FormField label="ISBN or reference" error={errors.isbn?.message} {...register('isbn')} />
          <FormField label="Shelf" error={errors.shelf?.message} {...register('shelf')} />
          <FormField label="Total copies" inputMode="numeric" error={errors.copies?.message} {...register('copies')} />
        </form>
      </Modal>
      <ConfirmDialog open={!!del} title="Delete book?" message={`“${del?.title}” and its loan history reference will be removed from this browser’s demo data.`} onCancel={() => setDel(null)} onConfirm={() => { remove.mutate([del!.id], { onSuccess: () => toast.success('Book deleted') }); setDel(null) }} />
      <Modal open={catOpen} onClose={() => setCatOpen(false)} size="sm" title="Book categories">
        <ul className="divide-y divide-line">{categories.map((c) => { const used = books.filter((b) => b.categoryId === c.id).length; return <li key={c.id} className="flex items-center justify-between py-2.5 text-sm"><span><b>{c.name}</b> <span className="text-muted">({used} books)</span></span><Button size="icon" variant="ghost" aria-label={`Delete category ${c.name}`} disabled={used > 0} title={used > 0 ? 'Move or delete its books first' : undefined} onClick={() => cats.remove.mutate([c.id])}><Trash2 className="size-4 text-danger-ink" /></Button></li> })}</ul>
        <div className="mt-4 flex items-start gap-2"><div className="flex-1"><FormField label="New category" value={newCat} onChange={(e) => setNewCat(e.target.value)} error={catError} /></div><Button className="mt-[1.65rem]" onClick={addCat}>Add</Button></div>
      </Modal>
    </Card>
  )
}
