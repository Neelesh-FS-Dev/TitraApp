import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Contact } from '@src/types/contact';

interface ContactState {
	contacts: Contact[] | [];
}

const initialState: ContactState = {
	contacts: []
};

const contactSlice = createSlice({
	name: 'contact',
	initialState,
	reducers: {
		setContacts: (state, action: PayloadAction<Contact[]>) => {
			state.contacts = action.payload;
		},
		clearContacts: (state) => {
			state.contacts = [];
		}
	}
});
export const { setContacts, clearContacts } = contactSlice.actions;
export default contactSlice.reducer;
