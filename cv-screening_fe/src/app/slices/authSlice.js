import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import authApi from '../../api/authApi'

export const loginThunk = createAsyncThunk(
  'auth/login',
  async ({ email, password, rememberMe }, { rejectWithValue }) => {
    try {
      const response = await authApi.signin(email, password, rememberMe)
      return response.data
    } catch (err) {
      if (err.response?.data?.accountDisabled) {
        return rejectWithValue({
          message: err.response.data.message,
          accountDisabled: true,
          email
        })
      }
      return rejectWithValue(err.response?.data?.message || 'Login failed')
    }
  }
)

export const logoutThunk = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authApi.signout()
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Logout failed')
    }
  }
)

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authApi.getMe()
      return response.data
    } catch {
      return rejectWithValue('Not authenticated')
    }
  }
)

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    isLoggedIn: false,
    loading: false,
    isInitialized: false,
    error: null,
  },
  reducers: {
    clearError(state) {
      state.error = null
    },
    // Cập nhật thông tin user trong state (dùng sau khi lưu profile thành công)
    updateUser(state, action) {
      if (state.user) {
        state.user = { ...state.user, ...action.payload }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginThunk.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.loading = false
        state.isLoggedIn = true
        state.user = action.payload
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false
        state.error = typeof action.payload === 'object' && action.payload !== null 
          ? action.payload.message 
          : action.payload
      })
      // Logout
      .addCase(logoutThunk.fulfilled, (state) => {
        state.user = null
        state.isLoggedIn = false
      })
      // Fetch current user
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false
        state.isLoggedIn = true
        state.isInitialized = true
        state.user = action.payload
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.loading = false
        state.isLoggedIn = false
        state.isInitialized = true
        state.user = null
      })
  },
})

export const { clearError, updateUser } = authSlice.actions
export default authSlice.reducer
