import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Shield } from 'lucide-react'
import { getExamInstructions, startExamAttempt } from '../../api/studentApi'

export default function ExamInstructionsPage() {
  const { examId } = useParams()
  const navigate = useNavigate()
  const [info, setInfo] = useState(null)
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    getExamInstructions(examId)
      .then(setInfo)
      .catch((err) => setError(err.response?.data?.detail || 'Failed to load instructions'))
  }, [examId])

  const handleStart = async () => {
    setError('')
    setStarting(true)
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen().catch(() => {})
      }
      const attempt = await startExamAttempt(examId)
      navigate(`/student/attempts/${attempt.attempt_id}`, { replace: true })
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not start examination')
      setStarting(false)
    }
  }

  if (error && !info) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      </div>
    )
  }

  if (!info) return <div className="p-8 text-center text-sm text-slate-500">Loading instructions...</div>

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div>
          <Link to="/student" className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">{info.title}</h1>
          {info.description && <p className="mt-1 text-sm text-slate-600">{info.description}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Duration</p>
            <p className="font-semibold text-slate-900">{info.duration_minutes} mins</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Questions</p>
            <p className="font-semibold text-slate-900">{info.question_count}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Marks</p>
            <p className="font-semibold text-slate-900">{info.total_marks}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Negative Marking</p>
            <p className="font-semibold text-slate-900">
              {info.negative_marking ? `-${info.negative_marks_per_wrong}` : 'None'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-base font-semibold text-slate-900">Examination Instructions</h2>
          <p className="whitespace-pre-line text-sm text-slate-700">
            {info.instructions || 'Answer all questions within the allotted time. Your answers are saved automatically.'}
          </p>
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-start gap-2">
            <Shield className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="space-y-1">
              <p className="font-semibold">Browser-Based Monitoring Rules</p>
              <ul className="list-disc space-y-1 pl-4 text-xs">
                <li>The examination will request fullscreen mode when you begin.</li>
                <li>Exiting fullscreen, switching browser tabs, or losing window focus is logged with a timestamp.</li>
                <li>
                  Maximum permitted violations: <strong>{info.max_violations}</strong>.{' '}
                  {info.auto_submit_on_violation
                    ? 'Exceeding this limit will automatically submit your exam.'
                    : 'Exceeding this limit will flag your attempt for review.'}
                </li>
              </ul>
            </div>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertTriangle className="h-4 w-4" /> {error}
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          I have read and understood the examination instructions and monitoring rules.
        </label>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={!agreed || starting}
            onClick={handleStart}
            className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            {starting ? 'Starting...' : 'Start Examination'}
          </button>
        </div>
      </div>
    </div>
  )
}
