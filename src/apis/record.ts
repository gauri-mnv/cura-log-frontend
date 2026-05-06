import { Axios } from '.';
import { ICreateRecord, IRecord, IRecordWithCategory } from '../types';

export async function createRecord(newRecord: ICreateRecord): Promise<IRecord> {
  const res = await Axios.post('/api/v1/records', {
    price: newRecord.price,
    notes: newRecord.notes,
    date: newRecord.date,
    patient: newRecord.patient,
    category: newRecord.category,
    isEmergency: newRecord.isEmergency,
    surchargePercent: newRecord.surchargePercent,
  });

  return res.data;
}

export async function fetchRecords(
  patientId: number,
): Promise<IRecordWithCategory[]> {
  const response = await Axios.get(`/api/v1/records/patient/${patientId}`);

  return response.data;
}

export async function updateRecord(record: IRecord): Promise<IRecord> {
  const res = await Axios.patch(`/api/v1/records/${record.id}`, {
    price: record.price,
    notes: record.notes,
    date: record.date,
    isEmergency: record.isEmergency,
    surchargePercent: record.surchargePercent,
  });

  return res.data;
}

export async function deleteRecord(id: number) {
  const url = `/api/v1/records/${id}`;

  const response = await Axios.delete(url);

  return response.data;
}

export async function getNotes(categoryId: number): Promise<string[]> {
  const url = `/api/v1/records/category/${categoryId}/notes`;
  const response = await Axios.get(url);

  return response.data;
}
