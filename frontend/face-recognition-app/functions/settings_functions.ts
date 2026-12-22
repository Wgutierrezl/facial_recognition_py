import api, { toApiError } from "./api_function";
import { SettingsResponse, SettingsUpdate } from "./models/settings";

// Reads the organization settings (any signed-in user).
export async function GetSettings(): Promise<SettingsResponse> {
    try {
        const response = await api.get<SettingsResponse>('/settings');
        return response.data;
    } catch (error: any) {
        throw toApiError(error, 'Error del servidor');
    }
}

// Saves the organization settings (admin only). 403: not an admin, 422: invalid format.
export async function UpdateSettings(data: SettingsUpdate): Promise<SettingsResponse> {
    try {
        const response = await api.put<SettingsResponse>('/settings', data);
        return response.data;
    } catch (error: any) {
        throw toApiError(error, 'Error del servidor');
    }
}
