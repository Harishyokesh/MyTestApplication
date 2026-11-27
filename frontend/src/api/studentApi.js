import axiosClient from './axiosClient'

export const getStudentExams = () =>
  axiosClient.get('/student/exams').then((r) => r.data)

export const getExamInstructions = (examId) =>
  axiosClient.get(`/student/exams/${examId}/instructions`).then((r) => r.data)

export const startExamAttempt = (examId) =>
  axiosClient.post(`/student/exams/${examId}/start`).then((r) => r.data)

export const restoreAttemptState = (attemptId) =>
  axiosClient.get(`/student/attempts/${attemptId}/state`).then((r) => r.data)

export const saveStudentAnswer = (attemptId, payload) =>
  axiosClient.put(`/student/attempts/${attemptId}/answer`, payload).then((r) => r.data)

export const logExamViolation = (attemptId, violationType, details = null) =>
  axiosClient
    .post(`/student/attempts/${attemptId}/violations`, {
      violation_type: violationType,
      details,
    })
    .then((r) => r.data)

export const submitExamAttempt = (attemptId, auto = false) =>
  axiosClient
    .post(`/student/attempts/${attemptId}/submit`, null, { params: { auto } })
    .then((r) => r.data)

export const getStudentResult = (attemptId) =>
  axiosClient.get(`/student/attempts/${attemptId}/result`).then((r) => r.data)
