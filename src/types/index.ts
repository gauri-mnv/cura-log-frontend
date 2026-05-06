import { EIconName } from '../common/icon-name.enum';

export interface IUser {
  username: string;
  password: string;
}

export interface IPatient {
  id: number;
  name: string;
  currency: string;
}

export type TCategoryType = 'fixed' | 'variable';

export interface ICategory {
  id: number;
  name: string;
  icon: EIconName;
  enable: boolean;
  type: TCategoryType;
  editable: boolean;
}

export interface IRecord {
  id: number;
  price: number;
  notes: string;
  date: string;
  isEmergency: boolean;
  surchargePercent: number;
  surchargeAmount: number;
}

export interface IRecordWithCategory extends IRecord {
  category: ICategory;
  patient?: IPatient;
  patientId?: number;
}
export interface IPatientRecordWithCategory extends IPatient {
  records: IRecordWithCategory[];
}
export interface LoginResponse {
  access_token: string;
  user: IUserInfo;
}

export interface ICreatePatient extends IPatient {
  userId: number;
}

export interface ICreateCategory extends ICategory {
  userId: number;
}

export interface ICreateRecord extends IRecord {
  patient: IPatient;
  category: ICategory;
}

export interface IUserInfo {
  id: number;
  username: string;
  email: string;
  categoryOrder: number[];
}

export interface IUpdatePasswordDto extends IUserInfo {
  oldPassword: string;
  newPassword: string;
}

export interface IGroupByCategoryRecord {
  variable: { [key: string]: IRecordWithCategory[] };
  fixed: { [key: string]: IRecordWithCategory[] };
}
