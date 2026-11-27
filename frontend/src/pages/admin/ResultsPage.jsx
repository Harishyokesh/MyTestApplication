import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import { downloadResultsExcel, getExam, getExamResults } from '../../api/adminApi'
import Pagination from '../../components/common/Pagination'

export default function ResultsPage() {
  const { examId } = useParams()
  const [exam, setExam] = useState(null)
  const [data, setData] = useState({ items: [], total: 0, page: 1, page_size: 25 })

  const loadResults = (page = 1) => {
    getExamResults(examId, page, 25).then(setData)
  }

  useEffect(() => {
    getExam(examId).then(setExam)
    loadResults(1)
  }, [examId])

  const handleExport = () => {
    downloadResultsExcel(examId, `${exam?.title || 'exam'}_results.xlsx`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/admin/exams" className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Examinations
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">Results: {exam?.title}</h1>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Download className="h-4 w-4" /> Download Excel (.xlsx)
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
                <th className="px-4 py-3">Attempted</th>
                <th className="px-4 py-3">Correct</th>
                <th className="px-4 py-3">Wrong</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">%</th>
                <th className="px-4 py-3">Violations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {data.items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                    No submitted results yet.
                  </td>
                </tr>
              ) : (
                data.items.map((r) => (
                  <tr key={r.result_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{r.roll_number}</td>
                    <td className="px-4 py-3 text-slate-700">{r.student_name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{r.status}</td>
                    <td className="px-4 py-3 text-slate-700">{r.attempted_count} / {r.total_questions}</td>
                    <td className="px-4 py-3 text-emerald-700 font-medium">{r.correct_count}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{r.wrong_count}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{r.score} / {r.max_score}</td>
                    <td className="px-4 py-3 text-slate-700">{r.percentage}%</td>
                    <td className="px-4 py-3">
                      <span className={r.is_flagged ? 'font-semibold text-red-600' : 'text-slate-600'}>
                        {r.violation_count} {r.is_flagged ? '(Flagged)' : ''}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={data.page} pageSize={data.page_size} total={data.total} onPageChange={loadResults} />
      </div>
    </div>
  )
}
