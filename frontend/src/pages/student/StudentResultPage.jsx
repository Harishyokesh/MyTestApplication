import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { getStudentResult } from '../../api/studentApi'

export default function StudentResultPage() {
  const { attemptId } = useParams()
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getStudentResult(attemptId)
      .then(setResult)
      .catch((err) => setError(err.response?.data?.detail || 'Could not load result'))
  }, [attemptId])

  if (error) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      </div>
    )
  }

  if (!result) return <div className="p-8 text-center text-sm text-slate-500">Loading result...</div>

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-lg space-y-6 rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">Examination Submitted</h1>
            <p className="text-sm text-slate-500">{result.exam_title}</p>
          </div>
        </div>

        {!result.results_published ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            Your responses have been recorded ({result.attempted_count} of {result.total_questions} answered).
            Results will be visible once enabled by the administrator.
          </div>
        ) : (
          <div className="space-y-3 rounded-lg bg-slate-50 p-5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Score</span>
              <span className="text-lg font-bold text-indigo-700">
                {result.score} / {result.max_score} ({result.percentage}%)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Attempted</span>
              <span className="font-medium text-slate-900">{result.attempted_count} / {result.total_questions}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Correct</span>
              <span className="font-medium text-emerald-700">{result.correct_count}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Wrong</span>
              <span className="font-medium text-red-600">{result.wrong_count}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Recorded Violations</span>
              <span className="font-medium text-slate-900">{result.violation_count}</span>
            </div>
          </div>
        )}

        <Link
          to="/student"
          className="block w-full rounded-lg bg-slate-900 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-slate-800"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
