import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { getExam, getLiveExamStatus } from '../../api/adminApi'
import Pagination from '../../components/common/Pagination'

export default function LiveMonitorPage() {
  const { examId } = useParams()
  const [exam, setExam] = useState(null)
  const [data, setData] = useState({ items: [], total: 0, page: 1, page_size: 25 })

  const loadLive = (page = 1) => {
    getLiveExamStatus(examId, page, 25).then(setData)
  }

  useEffect(() => {
    getExam(examId).then(setExam)
    loadLive(1)
    const timer = setInterval(() => loadLive(data.page), 10000)
    return () => clearInterval(timer)
  }, [examId])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/admin/exams" className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Examinations
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Live Status: {exam?.title}</h1>
        </div>
        <button
          type="button"
          onClick={() => loadLive(data.page)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" /> Refresh Now
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Roll No</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Violations</th>
                <th className="px-4 py-3">Started At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No students have started this examination yet.
                  </td>
                </tr>
              ) : (
                data.items.map((att) => (
                  <tr key={att.attempt_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{att.roll_number}</td>
                    <td className="px-4 py-3 text-slate-700">{att.student_name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          att.status === 'in_progress'
                            ? 'bg-blue-100 text-blue-700'
                            : att.is_flagged
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {att.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {att.answered_count} / {att.total_questions}
                    </td>
                    <td className="px-4 py-3">
                      <span className={att.violation_count > 0 ? 'font-semibold text-red-600' : 'text-slate-600'}>
                        {att.violation_count} {att.is_flagged ? '(Flagged)' : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(att.started_at + 'Z').toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={data.page} pageSize={data.page_size} total={data.total} onPageChange={loadLive} />
      </div>
    </div>
  )
}
