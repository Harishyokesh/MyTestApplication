import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckSquare, UserPlus } from 'lucide-react'
import {
  assignAllStudents,
  assignStudents,
  getExam,
  getExamAssignments,
  listStudents,
} from '../../api/adminApi'
import Pagination from '../../components/common/Pagination'

export default function AssignStudentsPage() {
  const { examId } = useParams()
  const [exam, setExam] = useState(null)
  const [students, setStudents] = useState({ items: [], total: 0, page: 1, page_size: 25 })
  const [assignedIds, setAssignedIds] = useState(new Set())
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [message, setMessage] = useState('')

  const loadData = (page = 1) => {
    listStudents('', page, 25).then(setStudents)
    getExamAssignments(examId).then((res) => setAssignedIds(new Set(res.student_ids)))
  }

  useEffect(() => {
    getExam(examId).then(setExam)
    loadData(1)
  }, [examId])

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleAssignSelected = async () => {
    if (selectedIds.size === 0) return
    const res = await assignStudents(examId, Array.from(selectedIds))
    setMessage(`Assigned ${res.newly_assigned} new student(s).`)
    setSelectedIds(new Set())
    loadData(students.page)
  }

  const handleAssignAll = async () => {
    const res = await assignAllStudents(examId)
    setMessage(`Assigned ${res.newly_assigned} new student(s) (all registered students).`)
    loadData(students.page)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/admin/exams" className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Examinations
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Assign Students: {exam?.title}</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleAssignSelected}
            disabled={selectedIds.size === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            <UserPlus className="h-4 w-4" /> Assign Selected ({selectedIds.size})
          </button>
          <button
            type="button"
            onClick={handleAssignAll}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CheckSquare className="h-4 w-4" /> Assign All Students
          </button>
        </div>
      </div>

      {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Select</th>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {students.items.map((s) => {
                const isAssigned = assignedIds.has(s.id)
                return (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        disabled={isAssigned}
                        checked={isAssigned || selectedIds.has(s.id)}
                        onChange={() => toggleSelect(s.id)}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{s.roll_number}</td>
                    <td className="px-4 py-3 text-slate-700">{s.full_name}</td>
                    <td className="px-4 py-3 text-slate-600">{s.email}</td>
                    <td className="px-4 py-3">
                      {isAssigned ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          Assigned
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          Not Assigned
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <Pagination page={students.page} pageSize={students.page_size} total={students.total} onPageChange={loadData} />
      </div>
    </div>
  )
}
