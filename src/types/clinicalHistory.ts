export interface ClinicalHistory {
    id: number;
    patientId: number;
    odontogram?: any;
    medicalHistory?: string;
    allergies?: string;
    observations?: string;
    createdAt?: string;
    updatedAt?: string;
    patient?: {
        id: number;
        fullName: string;
        medicalRecordNum: string;
    };
}

export type TreatmentKind = 'CONSULTATION' | 'TREATMENT';

export interface Treatment {
    id: number;
    clinicId: number;
    clinicalHistoryId: number;
    name: string;
    description?: string;
    type: 'DIAGNOSIS' | 'PREVENTIVE' | 'RESTORATIVE' | 'ENDODONTIC' | 'PERIODONTAL' | 'ORTHODONTIC' | 'SURGICAL' | 'PROSTHETIC' | 'AESTHETIC' | 'MAINTENANCE';
    kind: TreatmentKind;              
    estimatedSessions: number;
    status: 'PLANNED' | 'IN_PROGRESS' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';
    startDate?: string;
    endDate?: string;
    totalCost?: number;
    discount?: number;
    finalAmount?: number;
    amountPaid?: number;
    remainingBalance?: number;
    paymentStatus?: 'UNPAID' | 'PARTIAL' | 'PAID' | 'CANCELLED';
    patient?: {
        id: number;
        fullName: string;
        medicalRecordNum: string;
        email?: string;
        phoneNumber?: string;
        birthDate?: string;
        address?: string;
        createdAt?: string;
    };
    createdAt?: string;
    updatedAt?: string;
    sessions?: TreatmentSession[];
    payments?: any[];
}

export interface TreatmentSession {
    id: number;
    treatmentId: number;
    sessionNumber: number;
    description: string;
    notes?: string;
    procedures?: any;
    appointmentId?: number | null;
    sessionDate?: string;
    status?: 'PENDING' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED';
    isCompleted?: boolean;
    completedAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface FirstSessionDto {
    description: string;
    notes?: string;
    procedures?: any;
    sessionDate?: string;
    appointmentId?: number;
}

export interface CreateTreatmentDto {
    kind: TreatmentKind;               
    name: string;
    description?: string;
    type: Treatment['type'];
    estimatedSessions: number;
    totalCost?: number;
    discount?: number;
    paymentAmount?: number;
    paymentMethod?: string;
    paymentReference?: string;
    firstSession?: FirstSessionDto;
}

export interface CreateTreatmentSessionDto {
    treatmentId: number;
    sessionNumber: number;
    description: string;
    notes?: string;
    procedures?: any;
    appointmentId?: number;
}