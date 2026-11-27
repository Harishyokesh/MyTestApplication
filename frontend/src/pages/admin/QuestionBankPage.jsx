import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Edit, Plus, Trash2, Upload } from 'lucide-react'
import {
  addQuestion,
  deleteQuestion,
  getExam,
  listQuestions,
  updateQuestion,
  uploadQuestionsExcel,
} from '../../api/adminApi'
import Pagination from '../../components/common/Pagination'

const emptyQuestion = () => ({
  question_text: '',
  marks: 1,
  options: [
    { option_text: '', is_correct: true },
    { option_text: '', is_correct: false },
    { option_text: '', is_correct: false },
    { option_text: '', is_correct: false },
  ],
})

export default function QuestionBankPage() {
  const { examId } = useParams()
  const [exam, setExam] = useState(null)
  const [data, setData] = useState({ items: [], total: 0, page: 1, page_size: 25 })
  const [form, setForm] = useState(emptyQuestion)
  const [editingId, setEditingId] = useState(null)
  const [excelFile, setExcelFile] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadQuestions = (page = 1) => {
    listQuestions(examId, page, 25).then(setData)
  }

  useEffect(() => {
    getExam(examId).then(setExam)
    loadQuestions(1)
  }, [examId])

  const handleSaveQuestion = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    try {
      const payload = {
        question_text: form.question_text,
        marks: Number(form.marks),
        options: form.options,
      }
      if (editingId) {
        await updateQuestion(editingId, payload)
        setMessage('Question updated.')
      } else {
        await addQuestion(examId, payload)
        setMessage('Question added.')
      }
      setForm(emptyQuestion())
      setEditingId(null)
      loadQuestions(data.page)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save question')
    }
  }

  const handleExcelUpload = async (e) => {
    e.preventDefault()
    if (!excelFile) return
    setError('')
    setMessage('')
    try {
      const res = await uploadQuestionsExcel(examId, excelFile)
      setMessage(`Uploaded ${res.inserted} questions from Excel.`)
      setExcelFile(null)
      loadQuestions(1)
    } catch (err) {
      setError(err.response?.data?.detail || 'Excel upload failed')
    }
  }

  const handleEdit = (q) => {
    setEditingId(q.id)
    setForm({
      question_text: q.question_text,
      marks: q.marks,
      options: q.options.map((o) => ({ option_text: o.option_text, is_correct: o.is_correct })),
    })
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this question?')) return
    await deleteQuestion(id)
    loadQuestions(data.page)
  }

  const setCorrectOption = (index) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((o, i) => ({ ...o, is_correct: i === index })),
    }))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link to="/admin/exams" className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Examinations
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            Questions: {exam?.title || '...'}
          </h1>
        </div>
      </div>

      {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}
      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Add / Edit Question Form */}
        <form onSubmit={handleSaveQuestion} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? 'Edit Question' : 'Add MCQ Question'}
          </h2>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Question Text</label>
            <textarea
              rows={3}
              required
              value={form.question_text}
              onChange={(e) => setForm({ ...form, question_text: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="w-32">
            <label className="mb-1 block text-sm font-medium text-slate-700">Marks</label>
            <input
              type="number"
              min={0.25}
              step="0.25"
              required
              value={form.marks}
              onChange={(e) => setForm({ ...form, marks: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">Options (select the correct answer)</label>
            {form.options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <input
                  type="radio"
                  name="correct_opt"
                  checked={opt.is_correct}
                  onChange={() => setCorrectOption(idx)}
                  className="h-4 w-4 text-indigo-600"
                />
                <input
                  type="text"
                  required
                  placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                  value={opt.option_text}
                  onChange={(e) => {
                    const updated = [...form.options]
                    updated[idx] = { ...updated[idx], option_text: e.target.value }
                    setForm({ ...form, options: updated })
                  }}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              {editingId ? 'Update Question' : 'Add Question'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null)
                  setForm(emptyQuestion())
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Excel Upload */}
        <form onSubmit={handleExcelUpload} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Bulk Upload via Excel</h2>
          <p className="text-xs text-slate-600">
            Upload an <code>.xlsx</code> file with columns:
            <br />
            <code>question_text</code>, <code>option_a</code>, <code>option_b</code>, <code>option_c</code>, <code>option_d</code>, <code>correct_option</code> (A/B/C/D), <code>marks</code>.
          </p>
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
          />
          <button
            type="submit"
            disabled={!excelFile}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
          >
            <Upload className="h-4 w-4" />
            Upload Excel
          </button>
        </form>
      </div>

      {/* Question List */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Question Bank ({data.total})</h2>
        </div>
        <div className="divide-y divide-slate-200">
          {data.items.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">No questions added yet.</p>
          ) : (
            data.items.map((q, idx) => (
              <div key={q.id} className="flex items-start justify-between gap-4 p-5">
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-900">
                    Q{(data.page - 1) * data.page_size + idx + 1}. {q.question_text}{' '}
                    <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {q.marks} marks
                    </span>
                  </p>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {q.options.map((o) => (
                      <div
                        key={o.id}
                        className={`rounded border px-3 py-1 text-xs ${
                          o.is_correct
                            ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-800'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {o.option_text}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(q)}
                    className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                  >
                    <Edit className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(q.id)}
                    className="rounded border border-slate-200 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        <Pagination page={data.page} pageSize={data.page_size} total={data.total} onPageChange={loadQuestions} />
      </div>
    </div>
  )
}
