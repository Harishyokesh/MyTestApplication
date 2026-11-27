import axiosClient from './axiosClient'

export const loginApi = (email, password) =>
  axiosClient.post('/auth/login', { email, password }).then((res) => res.data)

export const getMeApi = () =>
  axiosClient.get('/auth/me').then((res) => res.data)
