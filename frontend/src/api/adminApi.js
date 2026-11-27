import axiosClient from './axiosClient'

export const getDashboardStats = () =>
  axiosClient.get('/admin/dashboard').then((r) => r.data)

export const listExams = (page = 1, pageSize = 20) =>
  axiosClient.get('/admin/exams', { params: { page, page_size: pageSize } }).then((r) => r.data)

export const getExam = (examId) =>
  axiosClient.get(`/admin/exams/${examId}`).then((r) => r.data)

export const createExam = (data) =>
  axiosClient.post('/admin/exams', data).then((r) => r.data)

export const updateExam = (examId, data) =>
  axiosClient.put(`/admin/exams/${examId}`, data).then((r) => r.data)

export const deleteExam = (examId) =>
  axiosClient.delete(`/admin/exams/${examId}`)

export const listQuestions = (examId, page = 1, pageSize = 25) =>
  axiosClient.get(`/admin/exams/${examId}/questions`, { params: { page, page_size: pageSize } }).then((r) => r.data)

export const addQuestion = (examId, data) =>
  axiosClient.post(`/admin/exams/${examId}/questions`, data).then((r) => r.data)

export const updateQuestion = (questionId, data) =>
  axiosClient.put(`/admin/questions/${questionId}`, data).then((r) => r.data)

export const deleteQuestion = (questionId) =>
  axiosClient.delete(`/admin/questions/${questionId}`)

export const uploadQuestionsExcel = (examId, file) => {
  const formData = new FormData()
  formData.append('file', file)
  return axiosClient
    .post(`/admin/exams/${examId}/questions/upload-excel`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data)
}

export const listStudents = (search = '', page = 1, pageSize = 25) =>
  axiosClient.get('/admin/students', { params: { search, page, page_size: pageSize } }).then((r) => r.data)

export const createStudent = (data) =>
  axiosClient.post('/admin/students', data).then((r) => r.data)

export const getExamAssignments = (examId) =>
  axiosClient.get(`/admin/exams/${examId}/assignments`).then((r) => r.data)

export const assignStudents = (examId, studentIds) =>
  axiosClient.post(`/admin/exams/${examId}/assign`, { student_ids: studentIds }).then((r) => r.data)

export const assignAllStudents = (examId) =>
  axiosClient.post(`/admin/exams/${examId}/assign-all`).then((r) => r.data)

export const getLiveExamStatus = (examId, page = 1, pageSize = 25) =>
  axiosClient.get(`/admin/exams/${examId}/live`, { params: { page, page_size: pageSize } }).then((r) => r.data)

export const getExamResults = (examId, page = 1, pageSize = 25) =>
  axiosClient.get(`/admin/exams/${examId}/results`, { params: { page, page_size: pageSize } }).then((r) => r.data)

export const downloadResultsExcel = async (examId, filename) => {
  const response = await axiosClient.get(`/admin/exams/${examId}/results/export`, {
    responseType: 'blob',
  })
  const url = window.URL.createObjectURL(new Blob([response.data]))
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename || `exam_${examId}_results.xlsx`)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}
