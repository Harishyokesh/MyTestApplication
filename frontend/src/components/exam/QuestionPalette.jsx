export default function QuestionPalette({
  questions,
  currentIndex,
  answers,
  onSelect,
}) {
  const answeredCount = questions.filter((q) => answers[q.id]?.selected_option_id != null).length
  const reviewCount = questions.filter((q) => answers[q.id]?.is_marked_for_review).length

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">Question Navigation</h2>
        <p className="text-xs text-slate-500">
          {answeredCount} of {questions.length} answered · {reviewCount} marked
        </p>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {questions.map((q, idx) => {
          const ans = answers[q.id]
          const isAnswered = ans?.selected_option_id != null
          const isMarked = Boolean(ans?.is_marked_for_review)
          const isCurrent = idx === currentIndex

          let style = 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          if (isMarked && isAnswered) {
            style = 'border-purple-400 bg-purple-100 text-purple-800'
          } else if (isMarked) {
            style = 'border-amber-400 bg-amber-100 text-amber-800'
          } else if (isAnswered) {
            style = 'border-emerald-400 bg-emerald-100 text-emerald-800'
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelect(idx)}
              className={`h-9 rounded-lg border text-xs font-semibold ${style} ${
                isCurrent ? 'ring-2 ring-indigo-600 ring-offset-1' : ''
              }`}
            >
              {idx + 1}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-emerald-400 bg-emerald-100" /> Answered
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-slate-300 bg-white" /> Unanswered
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-amber-400 bg-amber-100" /> Marked
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-purple-400 bg-purple-100" /> Answered & Marked
        </div>
      </div>
    </div>
  )
}
