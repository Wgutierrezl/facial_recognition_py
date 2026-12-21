import api, { getErrorMessage } from "./api_function";
import { AreaCreate, AreaResponse } from "./models/area";


export async function CreateArea(data:AreaCreate) : Promise<AreaResponse | void> {
    try{
        const response=await api.post<AreaResponse>('/areas', data)
        console.log(response.data);
        return response.data;

    }catch(error:any){
        // 409: duplicate name, 403: caller is not an admin, 422: invalid body
        throw new Error(getErrorMessage(error, 'Error del servidor'));

    }
    
}

export async function GetAllAreas() : Promise<AreaResponse[] | void> {
    try{
        const response=await api.get<AreaResponse[]>('/areas')
        console.log(response.data);
        return response.data;

    }catch(error:any){
        // An empty catalog is 200 []; only a missing or expired session is swallowed here
        if(error.response?.status===401){
            console.log(`ha ocurrido un error ${getErrorMessage(error, error.message)}`)
            return ;
        }
        
        throw error;

    }
    
}