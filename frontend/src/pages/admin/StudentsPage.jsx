import { useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { createStudent, listStudents } from '../../api/adminApi'
import Pagination from '../../components/common/Pagination'

export default function StudentsPage() {
  const [data, setData] = useState({ items: [], total: 0, page: 1, page_size: 25 })
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    roll_number: '',
    department: '',
    batch: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadStudents = (page = 1, query = search) => {
    listStudents(query, page, 25).then(setData)
  }

  useEffect(() => {
    loadStudents(1, '')
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    try {
      await createStudent(form)
      setMessage('Student registered.')
      setForm({ full_name: '', email: '', roll_number: '', department: '', batch: '', password: '' })
      loadStudents(1, search)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create student')
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    loadStudents(1, search)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Students</h1>
        <p className="text-sm text-slate-500">Manage registered student accounts</p>
      </div>

      {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}
      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3">
        <input
          type="text"
          required
          placeholder="Full Name"
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="email"
          required
          placeholder="Email Address"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="text"
          required
          placeholder="Roll Number"
          value={form.roll_number}
          onChange={(e) => setForm({ ...form, roll_number: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Department (optional)"
          value={form.department}
          onChange={(e) => setForm({ ...form, department: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="text"
          placeholder="Batch (optional)"
          value={form.batch}
          onChange={(e) => setForm({ ...form, batch: e.target.value })}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <div className="flex gap-2">
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Registered Students ({data.total})</h2>
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              placeholder="Search name, email, roll no..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
            >
              <Search className="h-4 w-4" /> Search
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Roll No</th>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Batch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">No students found.</td>
                </tr>
              ) : (
                data.items.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3 font-medium text-slate-900">{s.roll_number}</td>
                    <td className="px-5 py-3 text-slate-700">{s.full_name}</td>
                    <td className="px-5 py-3 text-slate-600">{s.email}</td>
                    <td className="px-5 py-3 text-slate-600">{s.department || '—'}</td>
                    <td className="px-5 py-3 text-slate-600">{s.batch || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={data.page} pageSize={data.page_size} total={data.total} onPageChange={(p) => loadStudents(p, search)} />
      </div>
    </div>
  )
}
