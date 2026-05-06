import { Axios } from '.';
import { IPatient, ICreatePatient, IPatientRecordWithCategory } from '../types';

export const fetchPatients = async (
  userId: number,
): Promise<IPatientRecordWithCategory[]> => {
  const response = await Axios.get(`/api/v1/patients/user/${userId}`);

  return response.data;
};

// Create patient mutation
export const createPatient = async (
  newPatient: Partial<ICreatePatient>,
): Promise<IPatient> => {
  const response = await Axios.post('/api/v1/patients', newPatient);
  return response.data;
};

export async function fetchPatient(id: number) {}

export async function updatePatient(patient: Partial<IPatient>): Promise<IPatient> {
  console.log(patient);
  const response = await Axios.patch(`/api/v1/patients/${patient.id}`, {
    name: patient.name,
    currency: patient.currency,
  });
  return response.data;
}

export async function deletePatient(id: number) {
  const url = `/api/v1/patients/${id}`;

  const response = await Axios.delete(url);

  return response.data;
}
