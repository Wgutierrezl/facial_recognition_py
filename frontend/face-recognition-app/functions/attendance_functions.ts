import api, { getErrorMessage } from "./api_function";
import * as FileSystem from 'expo-file-system';
import { File, Directory, Paths } from 'expo-file-system';
import { AttendanceEntrance, AttendanceExit, AttendanceFilter, AttendanceResponse } from "./models/attendance";
import { Buffer } from 'buffer';
import * as Sharing from 'expo-sharing';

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

//METHOD TO REGISTER ENTRANCE
export async function RegisterEntrance(data: AttendanceEntrance): Promise<AttendanceResponse | void> {
    try {
        console.log('🔵 INICIO RegisterEntrance');
        console.log('🔵 place_id:', data.place_id);
        console.log('🔵 file.uri:', data.file.uri);
        console.log('🔵 file.name:', data.file.name);
        console.log('🔵 file.type:', data.file.type);

        // ✅ Crear FormData correctamente para React Native
        const formData = new FormData();
        
        // Agregar place_id como string
        formData.append('place_id', data.place_id.toString());
        
        // ✅ CRÍTICO: Formato específico para React Native
        // React Native espera un objeto con uri, type, y name
        formData.append('image', {
            uri: data.file.uri,
            type: data.file.type || 'image/jpeg',
            name: data.file.name || 'face.jpg',
        } as any);

        console.log('📤 Enviando FormData a /attendance/check-in');

        const response = await api.post<AttendanceResponse>(
            '/attendance/check-in',
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                // ✅ IMPORTANTE: No transformar el request
                transformRequest: (data) => data,
            }
        );

        console.log('✅ Entrada registrada exitosamente:', response.data);
        return response.data;

    } catch (error: any) {
        console.error('❌ ERROR COMPLETO:', error);
        console.error('❌ Error.message:', error.message);
        console.error('❌ Error.code:', error.code);
        console.error('❌ Error.request:', error.request);
        console.error('❌ Error.response:', error.response);
        
        if (error.response) {
            const statusCode = error.response.status;
            const errorMessage = getErrorMessage(error, error.message);
            console.error(`❌ Backend respondió ${statusCode}: ${errorMessage}`);
            throw new Error(errorMessage);
        } else if (error.request) {
            // Request se hizo pero no hubo respuesta
            console.error('❌ Sin respuesta del servidor');
            console.error('❌ Request enviado:', error.request);
            throw new Error('El servidor no respondió. Verifica la conexión y que el servidor esté corriendo.');
        } else {
            // Error al configurar el request
            console.error('❌ Error al configurar request:', error.message);
            throw new Error('Error al preparar la petición: ' + error.message);
        }
    }
}

//METHOD TO REGISTER EXIT
export async function RegisterExit(data: AttendanceExit): Promise<AttendanceResponse | void> {
    try {
        console.log('🔵 INICIO RegisterExit');
        console.log('🔵 file.uri:', data.file.uri);
        console.log('🔵 file.name:', data.file.name);
        console.log('🔵 file.type:', data.file.type);

        const formData = new FormData();
        
        formData.append('image', {
            uri: data.file.uri,
            type: data.file.type || 'image/jpeg',
            name: data.file.name || 'face.jpg',
        } as any);

        console.log('📤 Enviando FormData a /attendance/check-out');

        const response = await api.post<AttendanceResponse>(
            '/attendance/check-out',
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
                transformRequest: (data) => data,
            }
        );

        console.log('✅ Salida registrada exitosamente:', response.data);
        return response.data;

    } catch (error: any) {
        console.error('❌ ERROR COMPLETO:', error);
        console.error('❌ Error.message:', error.message);
        console.error('❌ Error.code:', error.code);
        console.error('❌ Error.request:', error.request);
        console.error('❌ Error.response:', error.response);
        
        if (error.response) {
            const statusCode = error.response.status;
            const errorMessage = getErrorMessage(error, error.message);
            console.error(`❌ Backend respondió ${statusCode}: ${errorMessage}`);
            throw new Error(errorMessage);
        } else if (error.request) {
            console.error('❌ Sin respuesta del servidor');
            throw new Error('El servidor no respondió. Verifica la conexión.');
        } else {
            console.error('❌ Error al configurar request:', error.message);
            throw new Error('Error al preparar la petición: ' + error.message);
        }
    }
}

//METHOD TO GET ALL MY ATTENDANCE
export async function GetMyAttendance()  : Promise<AttendanceResponse[] | void>{
    try{
        

        const response=await api.get<AttendanceResponse[]>('/attendance/me')
        console.log(response.data);
        return response.data;

    }catch(error:any){
        // No attendance yet is 200 []; any error here is a real failure
        throw new Error(getErrorMessage(error, 'Error al obtener asistencias'));
    }
    
}

//METHOD TO GET THE ATTENDANCE OF ONE USER - ADMIN
export async function GetAttendanceByUserId(user_id:string)  : Promise<AttendanceResponse[]>{
    return GetAllAttendance({ user_id });
}

//METHOD TO GET ALL ATTENDANCE, OPTIONALLY FILTERED - ADMIN
export async function GetAllAttendance(filter: AttendanceFilter = {})  : Promise<AttendanceResponse[]>{
    try{
        const response=await api.get<AttendanceResponse[]>('/attendance', {
            params: toAttendanceParams(filter),
        })
        console.log(response.data);
        return response.data;

    }catch(error:any){
        // No matches is 200 []; 403: not an admin; 422: invalid filter value
        throw new Error(getErrorMessage(error, 'Error al obtener asistencias'));
    }
    
}

//METHOD TO GET THE ACTUAL ATTENDANCE BY THE STATE
export async function GetActualAttendance(): Promise<AttendanceResponse | void> {
    try {
        const response = await api.get<AttendanceResponse>('/attendance/me/current');
        console.log('✅ GetActualAttendance:', response.data);
        return response.data;

    } catch (error: any) {
        // ✅ 404 significa que no hay asistencia activa: no es un error
        if (error.response) {
            const statusCode = error.response.status;
            
            if (statusCode === 404) {
                console.log('ℹ️ El usuario aún no ha marcado entrada:', error.response.data?.detail);
                return; // Retornar vacío sin lanzar error
            }
        }
        
        console.error('❌ Error en GetActualAttendance:', error);
        throw error;
    }
}

//METHOD TO DOWNLOAD EXCEL REPORT
export async function DownloadExcelReport(data: AttendanceFilter) {
    try {
        const fileName = `reporte_asistencia_${Date.now()}.xlsx`;
        
        // Crear el File correctamente - pasando Paths.cache como primer argumento
        const file = new File(Paths.cache, fileName);

        // Descargar con Axios
        const response = await api.get('/attendance/report', {
            params: toAttendanceParams(data),
            responseType: 'arraybuffer', 
            headers: {
                'Accept': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            }
        });

        // Convertir arraybuffer a Uint8Array (bytes)
        const bytes = new Uint8Array(response.data);

        // Escribir el archivo
        await file.write(bytes);

        console.log('Archivo guardado en:', file.uri);

        // Compartir el archivo
        if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(file.uri, {
                mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                dialogTitle: 'Reporte de Asistencia',
                UTI: 'com.microsoft.excel.xlsx'
            });
        }

        return file.uri;

    } catch (error: any) {
        console.error('Error al descargar:', error);
        throw error;
    }
}