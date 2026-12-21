import api, { toApiError } from "./api_function";
import { PlaceCreate, PlaceResponse } from "./models/place";

// Creates a place (admin only). 409: duplicate name, 403: not an admin, 422: invalid body.
export async function CreatePlace(data: PlaceCreate): Promise<PlaceResponse> {
    try {
        const response = await api.post<PlaceResponse>('/places', data);
        return response.data;
    } catch (error: any) {
        throw toApiError(error, 'Error del servidor');
    }
}

// Lists every place. Returns nothing without a valid session (401).
export async function GetAllPlaces(): Promise<PlaceResponse[] | void> {
    try {
        const response = await api.get<PlaceResponse[]>('/places');
        return response.data;
    } catch (error: any) {
        if (error.response?.status === 401) return;
        throw error;
    }
}
