import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createExam, getExam, updateExam } from '../../api/adminApi'

function toLocalInputValue(utcIsoString) {
  if (!utcIsoString) return ''
  const date = new Date(utcIsoString.endsWith('Z') ? utcIsoString : `${utcIsoString}Z`)
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export default function ExamEditorPage() {
  const { examId } = useParams()
  const isEdit = Boolean(examId)
  const navigate = useNavigate()

  const [form, setForm] = useState({
    title: '',
    description: '',
    instructions: 'Read every question carefully. Do not exit fullscreen or switch tabs.',
    duration_minutes: 60,
    total_marks: 100,
    negative_marking: false,
    negative_marks_per_wrong: 0,
    start_time: '',
    end_time: '',
    max_violations: 3,
    auto_submit_on_violation: true,
    show_results: false,
    is_published: false,
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isEdit) {
      getExam(examId).then((data) => {
        setForm({
          title: data.title,
          description: data.description || '',
          instructions: data.instructions || '',
          duration_minutes: data.duration_minutes,
          total_marks: data.total_marks,
          negative_marking: data.negative_marking,
          negative_marks_per_wrong: data.negative_marks_per_wrong,
          start_time: toLocalInputValue(data.start_time),
          end_time: toLocalInputValue(data.end_time),
          max_violations: data.max_violations,
          auto_submit_on_violation: data.auto_submit_on_violation,
          show_results: data.show_results,
          is_published: data.is_published,
        })
      })
    }
  }, [examId, isEdit])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = {
        ...form,
        duration_minutes: Number(form.duration_minutes),
        total_marks: Number(form.total_marks),
        negative_marks_per_wrong: Number(form.negative_marks_per_wrong),
        max_violations: Number(form.max_violations),
        start_time: new Date(form.start_time).toISOString().replace('Z', ''),
        end_time: new Date(form.end_time).toISOString().replace('Z', ''),
      }
      if (isEdit) {
        await updateExam(examId, payload)
      } else {
        await createExam(payload)
      }
      navigate('/admin/exams')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save examination')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {isEdit ? 'Edit Examination' : 'Create Examination'}
        </h1>
        <p className="text-sm text-slate-500">Configure timing, marking scheme, and monitoring rules</p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Examination Title</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Instructions for Students</label>
          <textarea
            rows={3}
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Duration (minutes)</label>
            <input
              type="number"
              min={1}
              required
              value={form.duration_minutes}
              onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Total Marks</label>
            <input
              type="number"
              min={0}
              step="0.5"
              required
              value={form.total_marks}
              onChange={(e) => setForm({ ...form, total_marks: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Start Time (Local)</label>
            <input
              type="datetime-local"
              required
              value={form.start_time}
              onChange={(e) => setForm({ ...form, start_time: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">End Time (Local)</label>
            <input
              type="datetime-local"
              required
              value={form.end_time}
              onChange={(e) => setForm({ ...form, end_time: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <input
              id="neg_marking"
              type="checkbox"
              checked={form.negative_marking}
              onChange={(e) => setForm({ ...form, negative_marking: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <label htmlFor="neg_marking" className="text-sm font-medium text-slate-700">
              Enable Negative Marking
            </label>
          </div>
          {form.negative_marking && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Marks Deducted Per Wrong Answer
              </label>
              <input
                type="number"
                min={0}
                step="0.25"
                value={form.negative_marks_per_wrong}
                onChange={(e) => setForm({ ...form, negative_marks_per_wrong: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Max Permitted Violations</label>
            <input
              type="number"
              min={1}
              max={50}
              value={form.max_violations}
              onChange={(e) => setForm({ ...form, max_violations: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-2 pt-6">
            <input
              id="auto_submit_viol"
              type="checkbox"
              checked={form.auto_submit_on_violation}
              onChange={(e) => setForm({ ...form, auto_submit_on_violation: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <label htmlFor="auto_submit_viol" className="text-sm font-medium text-slate-700">
              Auto-submit when max violations reached (otherwise flag only)
            </label>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 border-t border-slate-200 pt-4">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm({ ...form, is_published: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Publish Examination
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.show_results}
              onChange={(e) => setForm({ ...form, show_results: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Allow Students to View Results
          </label>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/admin/exams')}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Examination'}
          </button>
        </div>
      </form>
    </div>
  )
}
