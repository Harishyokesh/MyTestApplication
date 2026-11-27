import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, Bookmark, ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import {
  logExamViolation,
  restoreAttemptState,
  saveStudentAnswer,
  submitExamAttempt,
} from '../../api/studentApi'
import CountdownTimer from '../../components/exam/CountdownTimer'
import QuestionPalette from '../../components/exam/QuestionPalette'
import SubmitModal from '../../components/exam/SubmitModal'

export default function ExamRunnerPage() {
  const { attemptId } = useParams()
  const navigate = useNavigate()

  const [attempt, setAttempt] = useState(null)
  const [answers, setAnswers] = useState({})
  const [currentIdx, setCurrentIdx] = useState(0)
  const [saveStatus, setSaveStatus] = useState('Saved')
  const [warningMsg, setWarningMsg] = useState('')
  const [violationCount, setViolationCount] = useState(0)
  const [showSubmitModal, setShowSubmitModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement))

  const lastViolationTsRef = useRef(0)
  const submittingRef = useRef(false)

  useEffect(() => {
    restoreAttemptState(attemptId).then((data) => {
      if (data.status !== 'in_progress') {
        navigate(`/student/attempts/${attemptId}/result`, { replace: true })
        return
      }
      setAttempt(data)
      setAnswers(data.saved_answers || {})
      setViolationCount(data.violation_count || 0)
    })
  }, [attemptId, navigate])

  const finalizeSubmit = useCallback(
    async (isAuto = false) => {
      if (submittingRef.current) return
      submittingRef.current = true
      setSubmitting(true)
      try {
        await submitExamAttempt(attemptId, isAuto)
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen().catch(() => {})
        }
        navigate(`/student/attempts/${attemptId}/result`, { replace: true })
      } catch {
        submittingRef.current = false
        setSubmitting(false)
      }
    },
    [attemptId, navigate]
  )

  const reportViolation = useCallback(
    async (type, details) => {
      if (submittingRef.current) return
      const now = Date.now()
      if (now - lastViolationTsRef.current < 800) return
      lastViolationTsRef.current = now

      try {
        const res = await logExamViolation(attemptId, type, details)
        setViolationCount(res.violation_count)
        setWarningMsg(
          `Warning (${res.violation_count}/${res.max_violations}): ${type.replace('_', ' ')} detected.`
        )
        if (res.auto_submitted) {
          if (document.fullscreenElement && document.exitFullscreen) {
            await document.exitFullscreen().catch(() => {})
          }
          navigate(`/student/attempts/${attemptId}/result`, { replace: true })
        }
      } catch {
        // Ignore transient network errors during violation logging
      }
    },
    [attemptId, navigate]
  )

  useEffect(() => {
    if (!attempt) return

    const onFullscreenChange = () => {
      const fs = Boolean(document.fullscreenElement)
      setIsFullscreen(fs)
      if (!fs) {
        reportViolation('fullscreen_exit', 'Student exited fullscreen mode')
      }
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        reportViolation('tab_switch', 'Browser tab hidden')
      }
    }

    const onWindowBlur = () => {
      if (!document.hidden) {
        reportViolation('window_blur', 'Browser window lost focus')
      }
    }

    document.addEventListener('fullscreenchange', onFullscreenChange)
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('blur', onWindowBlur)

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('blur', onWindowBlur)
    }
  }, [attempt, reportViolation])

  const persistAnswer = async (questionId, nextState) => {
    setAnswers((prev) => ({ ...prev, [questionId]: nextState }))
    setSaveStatus('Saving...')
    try {
      await saveStudentAnswer(attemptId, {
        question_id: questionId,
        selected_option_id: nextState.selected_option_id,
        is_marked_for_review: nextState.is_marked_for_review,
      })
      setSaveStatus('Saved')
    } catch {
      setSaveStatus('Save failed — retrying on next action')
    }
  }

  if (!attempt) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading examination...</div>
  }

  const currentQuestion = attempt.questions[currentIdx]
  const currentAnswer = answers[currentQuestion.id] || {
    selected_option_id: null,
    is_marked_for_review: false,
  }
  const answeredCount = attempt.questions.filter((q) => answers[q.id]?.selected_option_id != null).length
  const markedCount = attempt.questions.filter((q) => answers[q.id]?.is_marked_for_review).length
  const progressPct = Math.round((answeredCount / attempt.questions.length) * 100)

  const enterFullscreen = () => {
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {})
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <h1 className="text-base font-bold text-slate-900">{attempt.exam_title}</h1>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>Progress: {answeredCount}/{attempt.questions.length} ({progressPct}%)</span>
              <span>·</span>
              <span>{saveStatus}</span>
              <span>·</span>
              <span className={violationCount > 0 ? 'font-semibold text-red-600' : ''}>
                Violations: {violationCount}/{attempt.max_violations}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!isFullscreen && (
              <button
                type="button"
                onClick={enterFullscreen}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <Maximize2 className="h-3.5 w-3.5" /> Enter Fullscreen
              </button>
            )}
            <CountdownTimer
              initialSeconds={attempt.remaining_seconds}
              onExpire={() => finalizeSubmit(true)}
            />
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Submit Exam
            </button>
          </div>
        </div>
      </header>

      {warningMsg && (
        <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {warningMsg}
            </span>
            <button
              type="button"
              onClick={() => setWarningMsg('')}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-4">
        {/* Question Card */}
        <section className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-sm font-semibold text-indigo-600">
              Question {currentIdx + 1} of {attempt.questions.length}
            </span>
            <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {currentQuestion.marks} mark{currentQuestion.marks !== 1 ? 's' : ''}
            </span>
          </div>

          <p className="text-base font-medium leading-relaxed text-slate-900">
            {currentQuestion.question_text}
          </p>

          <div className="space-y-3">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = currentAnswer.selected_option_id === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    persistAnswer(currentQuestion.id, {
                      ...currentAnswer,
                      selected_option_id: opt.id,
                    })
                  }
                  className={`flex w-full items-center gap-3 rounded-lg border p-3.5 text-left text-sm transition-colors ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50 font-medium text-indigo-950'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-300 text-slate-600'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt.option_text}</span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  persistAnswer(currentQuestion.id, {
                    ...currentAnswer,
                    is_marked_for_review: !currentAnswer.is_marked_for_review,
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  currentAnswer.is_marked_for_review
                    ? 'border-amber-400 bg-amber-50 text-amber-800'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                {currentAnswer.is_marked_for_review ? 'Marked for Review' : 'Mark for Review'}
              </button>

              {currentAnswer.selected_option_id != null && (
                <button
                  type="button"
                  onClick={() =>
                    persistAnswer(currentQuestion.id, {
                      ...currentAnswer,
                      selected_option_id: null,
                    })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Clear Selection
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                type="button"
                disabled={currentIdx === attempt.questions.length - 1}
                onClick={() => setCurrentIdx((i) => Math.min(attempt.questions.length - 1, i + 1))}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Navigation Palette */}
        <aside className="lg:col-span-1">
          <QuestionPalette
            questions={attempt.questions}
            currentIndex={currentIdx}
            answers={answers}
            onSelect={setCurrentIdx}
          />
        </aside>
      </main>

      <SubmitModal
        isOpen={showSubmitModal}
        totalQuestions={attempt.questions.length}
        answeredCount={answeredCount}
        markedCount={markedCount}
        submitting={submitting}
        onCancel={() => setShowSubmitModal(false)}
        onConfirm={() => finalizeSubmit(false)}
      />
    </div>
  )
}
