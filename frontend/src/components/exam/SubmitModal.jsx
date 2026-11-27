export default function SubmitModal({
  isOpen,
  totalQuestions,
  answeredCount,
  markedCount,
  submitting,
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
        <h3 className="text-lg font-bold text-slate-900">Submit Examination?</h3>
        <p className="mt-2 text-sm text-slate-600">
          Once submitted, you cannot change your answers.
        </p>

        <div className="mt-4 space-y-1.5 rounded-lg bg-slate-50 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">Total Questions</span>
            <span className="font-semibold text-slate-900">{totalQuestions}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Answered</span>
            <span className="font-semibold text-emerald-700">{answeredCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Unanswered</span>
            <span className="font-semibold text-slate-900">{totalQuestions - answeredCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Marked for Review</span>
            <span className="font-semibold text-amber-700">{markedCount}</span>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Continue Exam
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Confirm Submit'}
          </button>
        </div>
      </div>
    </div>
  )
}
