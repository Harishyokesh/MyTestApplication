import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Edit, FileSpreadsheet, ListChecks, Plus, Trash2, UserPlus } from 'lucide-react'
import { deleteExam, listExams, updateExam } from '../../api/adminApi'
import Pagination from '../../components/common/Pagination'

export default function ExamListPage() {
  const [data, setData] = useState({ items: [], total: 0, page: 1, page_size: 20 })
  const [loading, setLoading] = useState(true)

  const loadExams = (page = 1) => {
    setLoading(true)
    listExams(page, 20)
      .then(setData)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadExams(1)
  }, [])

  const handleToggle = async (exam, field) => {
    await updateExam(exam.id, { [field]: !exam[field] })
    loadExams(data.page)
  }

  const handleDelete = async (examId) => {
    if (!window.confirm('Delete this examination and all its questions/attempts?')) return
    await deleteExam(examId)
    loadExams(data.page)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Examinations</h1>
          <p className="text-sm text-slate-500">Create, schedule, and manage MCQ examinations</p>
        </div>
        <Link
          to="/admin/exams/new"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Examination
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Questions</th>
                <th className="px-4 py-3">Assigned</th>
                <th className="px-4 py-3">Published</th>
                <th className="px-4 py-3">Results Visible</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">Loading...</td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No examinations created yet.
                  </td>
                </tr>
              ) : (
                data.items.map((exam) => (
                  <tr key={exam.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{exam.title}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(exam.start_time + 'Z').toLocaleString()} — {new Date(exam.end_time + 'Z').toLocaleString()}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{exam.duration_minutes} mins</td>
                    <td className="px-4 py-3 text-slate-700">{exam.question_count}</td>
                    <td className="px-4 py-3 text-slate-700">{exam.assigned_count}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggle(exam, 'is_published')}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          exam.is_published
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {exam.is_published ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggle(exam, 'show_results')}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          exam.show_results
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {exam.show_results ? 'Enabled' : 'Hidden'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/admin/exams/${exam.id}/edit`}
                          title="Edit Exam"
                          className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Edit className="h-4 w-4" />
                        </Link>
                        <Link
                          to={`/admin/exams/${exam.id}/questions`}
                          title="Manage Questions"
                          className="rounded border border-slate-200 p-1.5 text-indigo-600 hover:bg-indigo-50"
                        >
                          <ListChecks className="h-4 w-4" />
                        </Link>
                        <Link
                          to={`/admin/exams/${exam.id}/assign`}
                          title="Assign Students"
                          className="rounded border border-slate-200 p-1.5 text-blue-600 hover:bg-blue-50"
                        >
                          <UserPlus className="h-4 w-4" />
                        </Link>
                        <Link
                          to={`/admin/exams/${exam.id}/live`}
                          title="Live Monitor"
                          className="rounded border border-slate-200 p-1.5 text-emerald-600 hover:bg-emerald-50"
                        >
                          <Activity className="h-4 w-4" />
                        </Link>
                        <Link
                          to={`/admin/exams/${exam.id}/results`}
                          title="View Results"
                          className="rounded border border-slate-200 p-1.5 text-amber-600 hover:bg-amber-50"
                        >
                          <FileSpreadsheet className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(exam.id)}
                          title="Delete Exam"
                          className="rounded border border-slate-200 p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={data.page}
          pageSize={data.page_size}
          total={data.total}
          onPageChange={loadExams}
        />
      </div>
    </div>
  )
}
