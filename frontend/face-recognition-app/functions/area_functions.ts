import api, { toApiError } from "./api_function";
import { AreaCreate, AreaResponse } from "./models/area";

// Creates a area (admin only). 409: duplicate name, 403: not an admin, 422: invalid body.
export async function CreateArea(data: AreaCreate): Promise<AreaResponse> {
    try {
        const response = await api.post<AreaResponse>('/areas', data);
        return response.data;
    } catch (error: any) {
        throw toApiError(error, 'Error del servidor');
    }
}

// Lists every area. Returns nothing without a valid session (401).
export async function GetAllAreas(): Promise<AreaResponse[] | void> {
    try {
        const response = await api.get<AreaResponse[]>('/areas');
        return response.data;
    } catch (error: any) {
        if (error.response?.status === 401) return;
        throw error;
    }
}
