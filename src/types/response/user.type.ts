import { ResponseModel } from './index.type';

export class AuthData {
  id: string;
  name: string;
  email: string;
  role: string; //role code
  is_verified: boolean;
  token?: string;
  session_token?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class AuthResponse extends ResponseModel<AuthData> {
  message: string;
  data?: AuthData;
  datas?: AuthData[];
}
