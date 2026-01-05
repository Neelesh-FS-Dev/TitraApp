import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { RegisteredUser } from '@src/types/auth';

interface AuthState {
	user: RegisteredUser | null;
	allUsers: RegisteredUser[] | [];
}

const initialState: AuthState = {
	user: null,
	allUsers: []
};

const authSlice = createSlice({
	name: 'auth',
	initialState,
	reducers: {
		setCredentials: (state, action: PayloadAction<RegisteredUser>) => {
			state.user = action.payload;
		},
		saveUsersData: (state, action: PayloadAction<RegisteredUser[]>) => {
			state.allUsers = action.payload;
		},

		clearAuth: (state) => {
			state.user = null;
			state.allUsers = [];
		}
	}
});
export const { setCredentials, saveUsersData, clearAuth } = authSlice.actions;
export default authSlice.reducer;
