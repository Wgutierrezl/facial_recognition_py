import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import api, { imagePart, MULTIPART, toApiError } from "./api_function";
import { AttendanceEntrance, AttendanceExit, AttendanceFilter, AttendanceResponse } from "./models/attendance";

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// Sends the FormData as is: axios must not serialize React Native file parts.
const MULTIPART_RAW = { ...MULTIPART, transformRequest: (body: FormData) => body };

// Builds the query params shared by GET /attendance and GET /attendance/report.
// Dates are sent as YYYY-MM-DD; empty filters are omitted.
function toAttendanceParams(filter: AttendanceFilter = {}): Record<string, string | number> {
    const params: Record<string, string | number> = {};
    if (filter.user_id) params.user_id = filter.user_id;
    if (filter.place_id != null) params.place_id = filter.place_id;
    if (filter.area_id != null) params.area_id = filter.area_id;
    if (filter.start_date) params.from = toIsoDate(filter.start_date);
    if (filter.end_date) params.to = toIsoDate(filter.end_date);
    return params;
}

function toIsoDate(date: Date): string {
    return new Date(date).toISOString().slice(0, 10);
}

// A check-in/out failure: the message to show plus what the scanner needs to
// decide whether another photo can help.
export type AttendanceError = Error & {
    status?: number;
    detail?: string;
    network?: boolean;
};

// Like toApiError, but keeps the HTTP status, the backend detail and whether the server answered.
function toAttendanceError(error: any, fallback: string): AttendanceError {
    const detail = error?.response?.data?.detail;
    return Object.assign(toApiError(error, fallback), {
        status: error?.response?.status as number | undefined,
        detail: typeof detail === 'string' ? detail : undefined,
        network: !error?.response && !!error?.request,
    });
}

// Backend details for a photo whose face is unknown or belongs to someone else.
const FACE_MISS_DETAILS = ['Face not recognized', 'The face does not match the signed-in user'];

// True when another photo may succeed: no face in the photo (422), a face that was
// not recognized (400), or no answer from the server. Anything else (already checked in,
// no open check-in, session, service unavailable) will fail again the same way.
export function isRetryableFaceError(error: unknown): boolean {
    const failure = error as AttendanceError | undefined;
    if (!failure) return false;
    if (failure.network) return true;
    if (failure.status === 422) return true;
    return failure.status === 400 && FACE_MISS_DETAILS.includes(failure.detail ?? '');
}

// Checks in at a place, verifying the face.
export async function RegisterEntrance(data: AttendanceEntrance): Promise<AttendanceResponse> {
    try {
        const formData = new FormData();
        formData.append('place_id', data.place_id.toString());
        formData.append('image', imagePart(data.file));
        const response = await api.post<AttendanceResponse>('/attendance/check-in', formData, MULTIPART_RAW);
        return response.data;
    } catch (error: any) {
        throw toAttendanceError(error, 'Error al registrar la entrada');
    }
}

// Checks out of today's open attendance, verifying the face.
export async function RegisterExit(data: AttendanceExit): Promise<AttendanceResponse> {
    try {
        const formData = new FormData();
        formData.append('image', imagePart(data.file));
        const response = await api.post<AttendanceResponse>('/attendance/check-out', formData, MULTIPART_RAW);
        return response.data;
    } catch (error: any) {
        throw toAttendanceError(error, 'Error al registrar la salida');
    }
}

// The signed-in user's attendance history. No attendance yet is 200 [].
export async function GetMyAttendance(): Promise<AttendanceResponse[]> {
    try {
        const response = await api.get<AttendanceResponse[]>('/attendance/me');
        return response.data;
    } catch (error: any) {
        throw toApiError(error, 'Error al obtener asistencias');
    }
}

// Every attendance, optionally filtered (admin only). No matches is 200 [].
export async function GetAllAttendance(filter: AttendanceFilter = {}): Promise<AttendanceResponse[]> {
    try {
        const response = await api.get<AttendanceResponse[]>('/attendance', {
            params: toAttendanceParams(filter),
        });
        return response.data;
    } catch (error: any) {
        // 403: not an admin; 422: invalid filter value
        throw toApiError(error, 'Error al obtener asistencias');
    }
}

// Today's attendance. Returns nothing when the user has not checked in today (404).
export async function GetActualAttendance(): Promise<AttendanceResponse | void> {
    try {
        const response = await api.get<AttendanceResponse>('/attendance/me/current');
        return response.data;
    } catch (error: any) {
        if (error.response?.status === 404) return;
        throw error;
    }
}

// Downloads the Excel report for the filter and opens the share sheet. Returns the file URI.
export async function DownloadExcelReport(data: AttendanceFilter): Promise<string> {
    const file = new File(Paths.cache, `reporte_asistencia_${Date.now()}.xlsx`);
    const response = await api.get('/attendance/report', {
        params: toAttendanceParams(data),
        responseType: 'arraybuffer',
        headers: { Accept: XLSX_MIME },
    });
    file.write(new Uint8Array(response.data));

    if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
            mimeType: XLSX_MIME,
            dialogTitle: 'Reporte de Asistencia',
            UTI: 'com.microsoft.excel.xlsx',
        });
    }
    return file.uri;
}
