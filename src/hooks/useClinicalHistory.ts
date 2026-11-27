import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { clinicalHistoryService } from '@/services/clinicalHistory.service';
import { CreateTreatmentDto } from '@/types/clinicalHistory';
import { toast } from 'sonner';

export const clinicalHistoryKeys = {
    all: ['clinicalHistory'] as const,
    byPatient: (patientId: number) => [...clinicalHistoryKeys.all, 'patient', patientId] as const,
    treatments: (patientId: number) => [...clinicalHistoryKeys.all, 'treatments', patientId] as const,
    sessions: (treatmentId: number) => [...clinicalHistoryKeys.all, 'sessions', treatmentId] as const,
};

// Obtener historia clínica por paciente
export const useClinicalHistory = (patientId: number) => {
    return useQuery({
        queryKey: clinicalHistoryKeys.byPatient(patientId),
        queryFn: () => clinicalHistoryService.getByPatientId(patientId),
        enabled: !!patientId,
    });
};

// Obtener tratamientos por paciente
export const useTreatments = (patientId: number) => {
    return useQuery({
        queryKey: clinicalHistoryKeys.treatments(patientId),
        queryFn: () => clinicalHistoryService.getTreatmentsByPatient(patientId),
        enabled: !!patientId,
    });
};

// Crear tratamiento
export const useCreateTreatment = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ clinicalHistoryId, data }: { clinicalHistoryId: number; data: CreateTreatmentDto }) =>
            clinicalHistoryService.createTreatment(clinicalHistoryId, data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: clinicalHistoryKeys.treatments(variables.clinicalHistoryId) });
            const msg = variables.data.kind === 'CONSULTATION'
                ? 'Consulta creada exitosamente'
                : 'Tratamiento creado exitosamente';
            toast.success(msg);
        },
        onError: (error: any) => {
            toast.error(error?.response?.data?.message || 'Error al crear el registro');
        },
    });
};

// Actualizar tratamiento
export const useUpdateTreatment = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: any }) =>
            clinicalHistoryService.updateTreatment(id, data),
        onSuccess: (_, _variables) => {
            queryClient.invalidateQueries({ queryKey: clinicalHistoryKeys.all });
            toast.success('Tratamiento actualizado exitosamente');
        },
        onError: () => {
            toast.error('Error al actualizar tratamiento');
        },
    });
};

// Completar tratamiento
export const useCompleteTreatment = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => clinicalHistoryService.completeTreatment(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['treatments'] });
            toast.success('Tratamiento completado exitosamente');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Error al completar tratamiento');
        },
    });
};

// Iniciar tratamiento
export const useStartTreatment = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => clinicalHistoryService.startTreatment(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['treatments'] });
            toast.success('Tratamiento iniciado exitosamente');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Error al iniciar tratamiento');
        },
    });
};

// Iniciar tratamiento
export const useCancelTreatment = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => clinicalHistoryService.cancelTreatment(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['treatments'] });
            toast.success('Tratamiento iniciado exitosamente');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Error al iniciar tratamiento');
        },
    });
};

// Iniciar tratamiento
export const useDeleteTreatment = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: number) => clinicalHistoryService.deleteTreatment(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['treatments'] });
            toast.success('Tratamiento iniciado exitosamente');
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || 'Error al iniciar tratamiento');
        },
    });
};

// Crear sesión
export const useCreateSession = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: any) => clinicalHistoryService.createSession(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: clinicalHistoryKeys.all });
            toast.success('Sesión registrada exitosamente');
        },
        onError: () => {
            toast.error('Error al registrar sesión');
        },
    });
};

// Actualizar sesión
export const useUpdateSession = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: any }) =>
            clinicalHistoryService.updateSession(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: clinicalHistoryKeys.all });
            toast.success('Sesión actualizada exitosamente');
        },
        onError: () => {
            toast.error('Error al actualizar la sesión');
        },
    });
};