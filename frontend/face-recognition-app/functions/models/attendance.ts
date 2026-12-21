import { UserResponse } from "./user"
import { PlaceResponse } from "./place"
import { ImageFile } from "./user"

export interface AttendanceEntrance{
    place_id:number
    file: ImageFile
}

export interface AttendanceExit{
    file: ImageFile
}

export interface AttendanceResponse{
    id: number
    user: UserResponse
    place: PlaceResponse
    work_date: string // YYYY-MM-DD
    entry_time: string
    exit_time: string | null
    total_hours: number | null
    face_verified: string
}

export interface AttendanceFilter{
    user_id?:string
    place_id?:number
    area_id?:number
    start_date?: Date
    end_date?:Date
}

