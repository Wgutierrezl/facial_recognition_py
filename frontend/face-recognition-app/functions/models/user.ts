import { RoleResponse } from "./role";
import { PlaceResponse } from "./place";
import { AreaResponse } from "./area";


export interface UserResponse{
    user_id: string;
    name: string;
    email: string;
    role:RoleResponse
    area:AreaResponse
    place:PlaceResponse
    face_id: string;
}

export interface UserCreate{
    name: string;
    email: string;
    password: string;
    area_id:number
    place_id:number
    file: ImageFile;
}

export interface LogUser {
  image: ImageFile;
}

export interface ImageFile {
  uri: string;
  type?: string;
  name?: string;
}

export interface LoginDTO{
    email:string;
    password:string;
}

export interface SessionDTO{
    user_id:string;
    name:string;
    role:string;
    token:string;
}