import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Clock, LogOut, PlayCircle, Award } from 'lucide-react'
import { getStudentExams } from '../../api/studentApi'
import { useAuth } from '../../context/AuthContext'

export default function StudentDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getStudentExams()
      .then(setExams)
      .finally(() => setLoading(false))
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            <span>Student Examination Portal</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right text-xs">
              <p className="font-semibold text-slate-900">{user?.full_name}</p>
              <p className="text-slate-500">Roll: {user?.roll_number}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Available Examinations</h1>
          <p className="text-sm text-slate-500">View your scheduled assessments and results</p>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading examinations...</p>
        ) : exams.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No examinations are currently assigned to you.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {exams.map((exam) => {
              const now = new Date()
              const start = new Date(exam.start_time + 'Z')
              const end = new Date(exam.end_time + 'Z')
              const isOpen = now >= start && now <= end
              const isSubmitted = exam.attempt_status && exam.attempt_status !== 'in_progress'

              return (
                <div key={exam.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-lg font-semibold text-slate-900">{exam.title}</h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          isSubmitted
                            ? 'bg-emerald-100 text-emerald-700'
                            : exam.attempt_status === 'in_progress'
                            ? 'bg-amber-100 text-amber-700'
                            : isOpen
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isSubmitted
                          ? 'Completed'
                          : exam.attempt_status === 'in_progress'
                          ? 'In Progress'
                          : isOpen
                          ? 'Active'
                          : now < start
                          ? 'Upcoming'
                          : 'Closed'}
                      </span>
                    </div>

                    {exam.description && <p className="text-sm text-slate-600">{exam.description}</p>}

                    <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {exam.duration_minutes} mins
                      </span>
                      <span>Questions: {exam.question_count}</span>
                      <span>Total Marks: {exam.total_marks}</span>
                      {exam.negative_marking && (
                        <span className="text-amber-700">Negative: -{exam.negative_marks_per_wrong}/wrong</span>
                      )}
                    </div>

                    <p className="text-xs text-slate-400">
                      Window: {start.toLocaleString()} — {end.toLocaleString()}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                    {isSubmitted ? (
                      exam.show_results ? (
                        <div className="flex w-full items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                            <Award className="h-4 w-4" /> Score: {exam.score} / {exam.max_score} ({exam.percentage}%)
                          </span>
                          <button
                            type="button"
                            onClick={() => navigate(`/student/attempts/${exam.attempt_id}/result`)}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            View Details
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">Submitted. Results not yet published.</span>
                      )
                    ) : exam.attempt_status === 'in_progress' ? (
                      <button
                        type="button"
                        onClick={() => navigate(`/student/attempts/${exam.attempt_id}`)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
                      >
                        <PlayCircle className="h-4 w-4" /> Resume Examination
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!isOpen}
                        onClick={() => navigate(`/student/exams/${exam.id}/instructions`)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <PlayCircle className="h-4 w-4" /> {isOpen ? 'Read Instructions & Start' : 'Not Available'}
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
