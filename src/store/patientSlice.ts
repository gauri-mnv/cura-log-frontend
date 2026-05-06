import { PayloadAction, createSlice } from '@reduxjs/toolkit';

interface PatientState {
  id: number;
}

const initialState: PatientState = {
  id: Number(sessionStorage.getItem('FavPatient')) ?? 0,
};

const patientSlice = createSlice({
  name: 'patient',
  initialState,
  reducers: {
    updateFavPatient: (state, action: PayloadAction<number>) => {
      state.id = action.payload;
      sessionStorage.setItem('FavPatient', action.payload.toString());
    },
  },
});

export const { updateFavPatient } = patientSlice.actions;

export default patientSlice.reducer;
