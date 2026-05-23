import axiosClient from './axiosClient'

const searchApi = {
  globalSearch: (q, limit = 5) =>
    axiosClient.get('/search', { params: { q, limit } }),
}

export default searchApi
