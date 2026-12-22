import { useState } from 'react';
import { useAuthContext } from '@/components/context/AuthContext';
import { ImageFile, UserCreate } from '@/functions/models/user';

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  area: number | null;
  place: number | null;
}

// State, validation and submission of the employee registration form.
export function useRegisterForm(onRegisterSuccess: () => void) {
  const { registerUser } = useAuthContext();
  const [formData, setFormData] = useState<RegisterFormData>({
    name: '',
    email: '',
    password: '',
    area: null,
    place: null,
  });
  const [facialFile, setFacialFile] = useState<ImageFile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const setField = <K extends keyof RegisterFormData>(name: K, value: RegisterFormData[K]) => {
    setFormData({ ...formData, [name]: value });
  };

  // A new capture replaces the previous one and clears the error it may have caused.
  const setFace = (image: ImageFile) => {
    setFacialFile(image);
    setError('');
  };

  const submit = async () => {
    if (!formData.name || !formData.email || !formData.password || !formData.area || !formData.place) {
      setError('Todos los campos son obligatorios');
      return;
    }

    if (!facialFile) {
      setError('Debes capturar tu imagen facial');
      return;
    }

    const data: UserCreate = {
      name: formData.name,
      email: formData.email,
      password: formData.password,
      area_id: formData.area,
      place_id: formData.place,
      file: facialFile,
    };

    setSubmitting(true);
    // registerUser already alerted the failure; stay on the form so it can be fixed.
    const user = await registerUser(data);
    setSubmitting(false);
    if (user) {
      onRegisterSuccess();
    }
  };

  return { formData, setField, faceCaptured: facialFile !== null, setFace, submitting, error, submit };
}
