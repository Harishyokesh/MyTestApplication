import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/common/ProtectedRoute'
import AdminLayout from './components/admin/AdminLayout'
import LoginPage from './pages/LoginPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import ExamListPage from './pages/admin/ExamListPage'
import ExamEditorPage from './pages/admin/ExamEditorPage'
import QuestionBankPage from './pages/admin/QuestionBankPage'
import StudentsPage from './pages/admin/StudentsPage'
import AssignStudentsPage from './pages/admin/AssignStudentsPage'
import LiveMonitorPage from './pages/admin/LiveMonitorPage'
import ResultsPage from './pages/admin/ResultsPage'
import StudentDashboard from './pages/student/StudentDashboard'
import ExamInstructionsPage from './pages/student/ExamInstructionsPage'
import ExamRunnerPage from './pages/student/ExamRunnerPage'
import StudentResultPage from './pages/student/StudentResultPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="exams" element={<ExamListPage />} />
            <Route path="exams/new" element={<ExamEditorPage />} />
            <Route path="exams/:examId/edit" element={<ExamEditorPage />} />
            <Route path="exams/:examId/questions" element={<QuestionBankPage />} />
            <Route path="exams/:examId/assign" element={<AssignStudentsPage />} />
            <Route path="exams/:examId/live" element={<LiveMonitorPage />} />
            <Route path="exams/:examId/results" element={<ResultsPage />} />
            <Route path="students" element={<StudentsPage />} />
          </Route>

          {/* Student Routes */}
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRole="student">
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/exams/:examId/instructions"
            element={
              <ProtectedRoute allowedRole="student">
                <ExamInstructionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/attempts/:attemptId"
            element={
              <ProtectedRoute allowedRole="student">
                <ExamRunnerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/attempts/:attemptId/result"
            element={
              <ProtectedRoute allowedRole="student">
                <StudentResultPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
