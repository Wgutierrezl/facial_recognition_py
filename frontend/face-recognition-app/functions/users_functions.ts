import api, { imagePart, MULTIPART, toApiError } from "./api_function";
import { LoginDTO, LogUser, SessionDTO, UserCreate, UserResponse } from "./models/user";

// Registers an employee with their face photo.
export async function RegisterUser(data: UserCreate): Promise<UserResponse> {
    try {
        if (!data.file) {
            throw new Error('Se requiere una imagen facial para el registro');
        }
        const form = new FormData();
        form.append('name', data.name);
        form.append('email', data.email);
        form.append('password', data.password);
        form.append('area_id', data.area_id.toString());
        form.append('place_id', data.place_id.toString());
        form.append('file', imagePart(data.file, `facial_${Date.now()}.jpg`));

        const response = await api.post<UserResponse>('/auth/register', form, MULTIPART);
        return response.data;
    } catch (error: any) {
        // 409: email or face already registered, 400: photo rules, 422: no face detected
        throw toApiError(error, 'Error del servidor al registrar usuario');
    }
}

// Signs in by face. Returns nothing when the face is not recognized.
export async function GetUserByFaceId(data: LogUser): Promise<SessionDTO | void> {
    try {
        const form = new FormData();
        form.append('image', imagePart(data.image));
        const response = await api.post<SessionDTO>('/auth/login/face', form, MULTIPART);
        return response.data;
    } catch (error: any) {
        // 401: face not recognized, 422: no face detected in the image. A warning, not an
        // error: the face scanner retries every 1.5 s, so a miss is expected.
        console.warn('Error getting user by face id:', toApiError(error, 'Error').message);
    }
}

// Signs in with email and password. Returns nothing on invalid credentials (401).
export async function LoginManually(data: LoginDTO): Promise<SessionDTO | void> {
    try {
        const response = await api.post<SessionDTO>('/auth/login', data);
        return response.data;
    } catch (error: any) {
        if (error.response?.status === 401) return;
        throw error;
    }
}

// Lists every user (admin only). Returns nothing without a valid session (401).
export async function GetAllUsers(): Promise<UserResponse[] | void> {
    try {
        const response = await api.get<UserResponse[]>('/users');
        return response.data;
    } catch (error: any) {
        if (error.response?.status === 401) return;
        throw error;
    }
}

// The signed-in user's profile. Returns nothing on 401 (no session) or 404 (user deleted).
export async function GetProfile(): Promise<UserResponse | void> {
    try {
        const response = await api.get<UserResponse>('/users/me');
        return response.data;
    } catch (error: any) {
        const statusCode = error.response?.status;
        if (statusCode === 401 || statusCode === 404) return;
        throw error;
    }
}
