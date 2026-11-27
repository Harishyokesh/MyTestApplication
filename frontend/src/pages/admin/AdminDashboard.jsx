import { useEffect, useState } from 'react'
import { Activity, BookOpen, CheckCircle2, Users } from 'lucide-react'
import { getDashboardStats } from '../../api/adminApi'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getDashboardStats()
      .then(setStats)
      .catch((err) => setError(err.response?.data?.detail || 'Failed to load dashboard'))
  }, [])

  if (error) {
    return <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
  }

  if (!stats) {
    return <div className="text-sm text-slate-500">Loading dashboard statistics...</div>
  }

  const cards = [
    { label: 'Total Students', value: stats.total_students, icon: Users, color: 'text-indigo-600 bg-indigo-50' },
    { label: 'Total Examinations', value: stats.total_examinations, icon: BookOpen, color: 'text-blue-600 bg-blue-50' },
    { label: 'Active Examinations', value: stats.active_examinations, icon: Activity, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Completed Examinations', value: stats.completed_examinations, icon: CheckCircle2, color: 'text-slate-700 bg-slate-100' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="text-sm text-slate-500">Overview of students, examinations, and recent results</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">{card.label}</span>
                <div className={`rounded-lg p-2 ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-slate-900">{card.value}</p>
            </div>
          )
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Examination Results</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Roll No</th>
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Examination</th>
                <th className="px-6 py-3">Score</th>
                <th className="px-6 py-3">Percentage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {stats.recent_results.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    No examination results recorded yet.
                  </td>
                </tr>
              ) : (
                stats.recent_results.map((r, i) => (
                  <tr key={`${r.exam_id}-${r.roll_number}-${i}`} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-medium text-slate-900">{r.roll_number}</td>
                    <td className="px-6 py-3 text-slate-700">{r.student_name}</td>
                    <td className="px-6 py-3 text-slate-700">{r.exam_title}</td>
                    <td className="px-6 py-3 font-medium text-slate-900">
                      {r.score} / {r.max_score}
                    </td>
                    <td className="px-6 py-3 text-slate-700">{r.percentage}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
