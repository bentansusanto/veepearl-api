import { ResponseModel } from './index.type';

export class ProfileData {
  id: string;
  user_id: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  zip: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class ProfileResponse extends ResponseModel<ProfileData> {
  message: string;
  data?: ProfileData;
  datas?: ProfileData[];
}
