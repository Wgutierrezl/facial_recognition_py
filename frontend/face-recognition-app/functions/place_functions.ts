import api, { getErrorMessage } from "./api_function";
import { PlaceCreate, PlaceResponse } from "./models/place";
import { RoleResponse } from "./models/role";


export async function CreatePlace(data:PlaceCreate) : Promise<PlaceResponse | void> {
    try{
        const response=await api.post<PlaceResponse>('/places', data)
        console.log(response.data);
        return response.data;

    }catch(error:any){
        // 409: duplicate name, 403: caller is not an admin, 422: invalid body
        throw new Error(getErrorMessage(error, 'Error del servidor'));

    }
    
}

export async function GetAllPlaces() : Promise<PlaceResponse[] | void> {
    try{
        const response=await api.get<PlaceResponse[]>('/places')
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