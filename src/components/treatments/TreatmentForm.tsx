import { useForm, FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogDescription, DialogContent, DialogHeader, DialogTitle, } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useCreateTreatment, useUpdateTreatment } from '@/hooks/useTreatments';
import {
    User, Coins, CreditCard, AlertCircle, CalendarDays, Stethoscope,
    CheckCircle2, FileText, Percent, Lock, Loader2,
    Search, Shield, Wrench, Activity, Droplet, AlignCenter, Scissors, Award, Sparkles, Settings,
    AlertTriangle, ClipboardList, StickyNote, UserCheck, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import { usePatients } from '@/hooks/usePatients';
import { clinicalHistoryService } from '@/services/clinicalHistory.service';
import { toast } from 'sonner';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandInput } from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Treatment } from '@/types/treatment';
import { ZeroCostConfirmDialog } from '@/components/treatments/ZeroCostConfirmDialog';

// ============================================================
// SCHEMA DINÁMICO
// ============================================================
const buildTreatmentSchema = (isEditing: boolean) => {
    const base = z.object({
        kind: z.enum(['CONSULTATION', 'TREATMENT']),
        name: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
        description: z.string().optional(),
        type: z.enum(['DIAGNOSIS', 'PREVENTIVE', 'RESTORATIVE', 'ENDODONTIC', 'PERIODONTAL', 'ORTHODONTIC', 'SURGICAL', 'PROSTHETIC', 'AESTHETIC', 'MAINTENANCE']),
        estimatedSessions: z.number().min(0, 'Mínimo 0 sesión').max(20, 'Máximo 20 sesiones'),
        patientId: z
            .number({
                error: (issue) =>
                    issue.input === undefined
                        ? 'Debes seleccionar un paciente'
                        : 'Paciente inválido',
            })
            .min(1, 'Debes seleccionar un paciente'),
        totalCost: z.number()
            .min(0, 'El costo no puede ser negativo')
            .max(999999999, 'El costo es demasiado alto'),
        discount: z.preprocess(
            (val) => {
                if (val === '' || val === null || val === undefined) return 0;
                const num = Number(val);
                return isNaN(num) ? 0 : num;
            },
            z.number()
                .min(0, 'El descuento no puede ser negativo')
                .max(999999999, 'El descuento es demasiado alto')
                .default(0)
        ),
        paymentAmount: z.preprocess(
            (val) => {
                if (val === '' || val === null || val === undefined) return 0;
                const num = Number(val);
                return isNaN(num) ? 0 : num;
            },
            z.number()
                .min(0, 'El monto pagado no puede ser negativo')
                .default(0)
        ),
        paymentMethod: z.enum(['CASH', 'TRANSFER']).optional(),
        paymentReference: z.string().optional(),

        // Primera sesión (solo aplica en creación de tratamiento)
        firstSessionDate: z.string().optional(),
        firstSessionDescription: z.string().optional(),
        firstSessionProcedures: z.string().optional(),
        firstSessionNotes: z.string().optional(),
    });

    return base.superRefine((data, ctx) => {
        if (data.kind === 'TREATMENT' && data.estimatedSessions < 1) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['estimatedSessions'],
                message: 'Un tratamiento debe tener al menos 1 sesión',
            });
        }
        if (!isEditing && data.kind === 'TREATMENT') {
            if (!data.firstSessionDescription || data.firstSessionDescription.trim().length < 3) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['firstSessionDescription'],
                    message: 'La descripción de la primera sesión es obligatoria (mín. 3)',
                });
            }
            if (!data.firstSessionDate) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['firstSessionDate'],
                    message: 'La fecha de la primera sesión es obligatoria',
                });
            }
        }
    });
};

type TreatmentFormData = z.infer<ReturnType<typeof buildTreatmentSchema>>;
type FormTab = 'details' | 'session' | 'payment';

// ============================================================
// CONSTANTES
// ============================================================
const treatmentTypes = [
    { value: 'DIAGNOSIS', label: 'Diagnóstico', icon: Search },
    { value: 'PREVENTIVE', label: 'Preventivo', icon: Shield },
    { value: 'RESTORATIVE', label: 'Restaurador', icon: Wrench },
    { value: 'ENDODONTIC', label: 'Endodoncia', icon: Activity },
    { value: 'PERIODONTAL', label: 'Periodoncia', icon: Droplet },
    { value: 'ORTHODONTIC', label: 'Ortodoncia', icon: AlignCenter },
    { value: 'SURGICAL', label: 'Quirúrgico', icon: Scissors },
    { value: 'PROSTHETIC', label: 'Prótesis', icon: Award },
    { value: 'AESTHETIC', label: 'Estética', icon: Sparkles },
    { value: 'MAINTENANCE', label: 'Mantenimiento', icon: Settings },
];

const paymentMethods = [
    { value: 'CASH', label: 'Efectivo' },
    { value: 'TRANSFER', label: 'Transferencia' },
];

const paymentMethodLabels: Record<string, string> = {
    CASH: 'Efectivo',
    TRANSFER: 'Transferencia',
};

const defaultFormValues: TreatmentFormData = {
    kind: 'TREATMENT',
    name: '',
    description: '',
    type: 'DIAGNOSIS',
    estimatedSessions: 1,
    patientId: undefined as any,
    totalCost: 0,
    discount: 0,
    paymentAmount: 0,
    paymentMethod: undefined,
    paymentReference: '',
    firstSessionDate: new Date().toISOString().split('T')[0],
    firstSessionDescription: '',
    firstSessionProcedures: '',
    firstSessionNotes: '',
};

// Mapeo de tabs → campos (para validación por tab)
const TAB_FIELDS: Record<FormTab, (keyof TreatmentFormData)[]> = {
    details: ['patientId', 'name', 'type', 'estimatedSessions'],
    session: ['firstSessionDate', 'firstSessionDescription'],
    payment: ['totalCost', 'discount', 'paymentAmount'],
};

const FIELD_ID_MAP: Record<string, string> = {
    patientId: 'treatment-patient-trigger',
    name: 'treatment-name',
    type: 'treatment-type',
    estimatedSessions: 'treatment-estimatedSessions',
    totalCost: 'treatment-totalCost',
    discount: 'treatment-discount',
    paymentAmount: 'treatment-paymentAmount',
    paymentMethod: 'treatment-paymentMethod',
    firstSessionDate: 'firstSessionDate',
    firstSessionDescription: 'firstSessionDescription',
};

const FIELD_ORDER: (keyof TreatmentFormData)[] = [
    'patientId',
    'name',
    'type',
    'estimatedSessions',
    'totalCost',
    'discount',
    'paymentAmount',
    'paymentMethod',
    'firstSessionDate',
    'firstSessionDescription',
];

interface TreatmentFormProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    treatmentToEdit?: Treatment | null;
    onSuccess: () => void;
}

export function TreatmentForm({ open, onOpenChange, treatmentToEdit, onSuccess }: TreatmentFormProps) {
    const createTreatment = useCreateTreatment();
    const updateTreatment = useUpdateTreatment();
    const isEditing = !!treatmentToEdit;

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedClinicalHistoryId, setSelectedClinicalHistoryId] = useState<number | null>(null);
    const [isLoadingClinicalHistory, setIsLoadingClinicalHistory] = useState(false);
    const [popoverOpen, setPopoverOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<FormTab>('details');

    const [showZeroCostDialog, setShowZeroCostDialog] = useState(false);
    const [pendingFormData, setPendingFormData] = useState<TreatmentFormData | null>(null);

    const { data: patients, isLoading: patientsLoading } = usePatients({
        search: searchTerm || undefined,
        limit: 20,
    });

    const schema = useMemo(() => buildTreatmentSchema(isEditing), [isEditing]);

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        trigger,
        formState: { errors },
        reset,
    } = useForm<TreatmentFormData>({
        resolver: zodResolver(schema) as any,
        defaultValues: defaultFormValues,
    });

    const selectedPatientId = watch('patientId');
    const selectedPatient = patients?.data?.find(p => p.id === selectedPatientId);
    const kind = watch('kind');
    const isConsultation = kind === 'CONSULTATION';
    const totalCost = watch('totalCost') || 0;
    const discount = watch('discount') || 0;
    const paymentAmount = watch('paymentAmount') || 0;
    const paymentMethod = watch('paymentMethod');

    const finalAmount = totalCost - discount;
    const remainingBalance = finalAmount - paymentAmount;

    useEffect(() => {
        if (treatmentToEdit) {
            setValue('kind', (treatmentToEdit as any).kind || 'TREATMENT');
            setValue('name', treatmentToEdit.name);
            setValue('description', treatmentToEdit.description || '');
            setValue('type', treatmentToEdit.type as any);
            setValue('estimatedSessions', treatmentToEdit.estimatedSessions || 0);
            setValue('patientId', treatmentToEdit.patient?.id as any);
            setValue('totalCost', treatmentToEdit.totalCost ? Number(treatmentToEdit.totalCost) : 0);
            setValue('discount', (treatmentToEdit as any).discount ? Number((treatmentToEdit as any).discount) : 0);
            setValue('paymentAmount', (treatmentToEdit as any).amountPaid ? Number((treatmentToEdit as any).amountPaid) : 0);
            setValue('paymentMethod', (treatmentToEdit as any).paymentMethod || undefined);
        }
    }, [treatmentToEdit, setValue]);

    useEffect(() => {
        if (!open) {
            reset(defaultFormValues);
            setSelectedClinicalHistoryId(null);
            setSearchTerm('');
            setPopoverOpen(false);
            setActiveTab('details');
        }
    }, [open, reset]);

    useEffect(() => {
        if (isEditing) return;

        const fetchClinicalHistory = async () => {
            if (selectedPatientId) {
                setIsLoadingClinicalHistory(true);
                try {
                    const clinicalHistory = await clinicalHistoryService.getByPatientId(selectedPatientId);
                    setSelectedClinicalHistoryId(clinicalHistory.id);
                } catch (error) {
                    console.error('Error al obtener historia clínica:', error);
                    toast.error('Error al obtener la historia clínica del paciente');
                    setSelectedClinicalHistoryId(null);
                } finally {
                    setIsLoadingClinicalHistory(false);
                }
            } else {
                setSelectedClinicalHistoryId(null);
            }
        };

        fetchClinicalHistory();
    }, [selectedPatientId, isEditing]);

    // ── Cambio de kind ───────────────────────────────────────
    const handleKindChange = (newKind: 'CONSULTATION' | 'TREATMENT') => {
        if (isEditing) return;
        setValue('kind', newKind, { shouldValidate: true, shouldDirty: true });
        setActiveTab('details');

        if (newKind === 'CONSULTATION') {
            setValue('estimatedSessions', 0);
            setValue('firstSessionDescription', '');
            setValue('firstSessionProcedures', '');
            setValue('firstSessionNotes', '');
        } else {
            const current = watch('estimatedSessions');
            if (!current || current < 1) setValue('estimatedSessions', 1);
        }
    };

    // ── Navegación de tabs ──────────────────────────────────
    const validateCurrentTab = async (): Promise<boolean> => {
        return trigger(TAB_FIELDS[activeTab] as any);
    };

    const handleNextTab = async () => {
        const isValid = await validateCurrentTab();
        if (!isValid) {
            toast.error('Completa los campos de esta sección', { duration: 3000 });
            return;
        }
        if (isConsultation) {
            if (activeTab === 'details') setActiveTab('payment');
        } else {
            if (activeTab === 'details') setActiveTab('session');
            else if (activeTab === 'session') setActiveTab('payment');
        }
    };

    const handlePrevTab = () => {
        if (isConsultation) {
            if (activeTab === 'payment') setActiveTab('details');
        } else {
            if (activeTab === 'session') setActiveTab('details');
            else if (activeTab === 'payment') setActiveTab('session');
        }
    };

    // ¿La tab tiene errores?
    const tabHasError = (tab: FormTab): boolean =>
        TAB_FIELDS[tab].some((f) => errors[f] !== undefined);

    // ── Submit ──────────────────────────────────────────────
    const executeSubmit = async (data: TreatmentFormData) => {
        try {
            // ============ EDICIÓN ============
            if (isEditing && treatmentToEdit) {
                const payload = {
                    name: data.name.trim(),
                    description: data.description?.trim() || '',
                    type: data.type,
                    estimatedSessions: data.kind === 'CONSULTATION' ? 0 : Number(data.estimatedSessions),
                };

                await updateTreatment.mutateAsync({
                    id: treatmentToEdit.id,
                    data: payload,
                });

                reset(defaultFormValues);
                onSuccess();
                onOpenChange(false);
                return;
            }

            // ============ CREACIÓN ============
            if (isLoadingClinicalHistory) {
                toast.warning('Esperá un momento', {
                    description: 'Estamos preparando la historia clínica del paciente. Reintentá en unos segundos.',
                    duration: 3000,
                });
                return;
            }

            if (!selectedClinicalHistoryId) {
                toast.error('No se encontró la historia clínica del paciente');
                return;
            }

            if (!data.patientId) {
                toast.error('Debes seleccionar un paciente');
                return;
            }

            const isFree = Number(data.totalCost) === 0;
            const computedFinal = Number(data.totalCost) - Number(data.discount || 0);

            // Consulta → el pago es el monto final (asume pago completo). Tratamiento → lo que el usuario escribió.
            const actualPaymentAmount = data.kind === 'CONSULTATION'
                ? computedFinal
                : Number(data.paymentAmount || 0);

            const treatmentData: any = {
                kind: data.kind,
                name: data.name.trim(),
                description: data.description?.trim() || '',
                type: data.type,
                estimatedSessions: data.kind === 'CONSULTATION' ? 0 : Number(data.estimatedSessions || 1),
                totalCost: Number(data.totalCost),
                discount: Number(data.discount || 0),
                paymentAmount: isFree ? 0 : actualPaymentAmount,
            };

            if (!isFree && actualPaymentAmount > 0 && data.paymentMethod) {
                treatmentData.paymentMethod = data.paymentMethod;
                if (data.paymentReference) {
                    treatmentData.paymentReference = data.paymentReference;
                }
            }

            if (data.kind === 'TREATMENT') {
                treatmentData.firstSession = {
                    description: data.firstSessionDescription?.trim(),
                    notes: data.firstSessionNotes?.trim() || undefined,
                    procedures: data.firstSessionProcedures?.trim()
                        ? { text: data.firstSessionProcedures.trim() }
                        : undefined,
                    sessionDate: data.firstSessionDate
                        ? new Date(data.firstSessionDate).toISOString()
                        : new Date().toISOString(),
                };
            }

            await createTreatment.mutateAsync({
                clinicalHistoryId: selectedClinicalHistoryId,
                data: treatmentData,
            });

            reset(defaultFormValues);
            setSelectedClinicalHistoryId(null);
            setSearchTerm('');
            onSuccess();
            onOpenChange(false);
        } catch (error) {
            console.error('Error al guardar tratamiento:', error);
        }
    };

    const onSubmit = (data: TreatmentFormData) => {
        if (Number(data.totalCost) === 0) {
            setPendingFormData(data);
            setShowZeroCostDialog(true);
            return;
        }
        executeSubmit(data);
    };

    const handleConfirmZeroCost = async () => {
        if (!pendingFormData) return;
        const formData = pendingFormData;
        setShowZeroCostDialog(false);
        setPendingFormData(null);
        await executeSubmit(formData);
    };

    const onError = (formErrors: FieldErrors<TreatmentFormData>) => {
        // Saltar a la tab con el primer error
        if (!isEditing) {
            if (isConsultation) {
                if (TAB_FIELDS.details.some((f) => formErrors[f])) {
                    setActiveTab('details');
                } else if (TAB_FIELDS.payment.some((f) => formErrors[f])) {
                    setActiveTab('payment');
                }
            } else {
                for (const tab of ['details', 'session', 'payment'] as FormTab[]) {
                    if (TAB_FIELDS[tab].some((f) => formErrors[f])) {
                        setActiveTab(tab);
                        break;
                    }
                }
            }
        }

        const firstError = FIELD_ORDER.find((field) => formErrors[field]);
        if (!firstError) return;

        const elementId = FIELD_ID_MAP[firstError] || firstError;
        const el = document.getElementById(elementId);

        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            try {
                el.focus({ preventScroll: true });
            } catch { }

            el.classList.add('ring-2', 'ring-red-500', 'ring-offset-2', 'transition-all', 'duration-300');
            setTimeout(() => {
                el.classList.remove('ring-2', 'ring-red-500', 'ring-offset-2');
            }, 2500);
        }

        toast.error('Completa los campos requeridos', {
            description: 'Revisa los campos marcados en rojo.',
            duration: 4000,
        });
    };

    const handleSelectPatient = (patientId: number) => {
        if (isEditing) return;
        setValue('patientId', patientId, { shouldValidate: true, shouldDirty: true });
        setPopoverOpen(false);
        setSearchTerm('');
    };

    const isSubmitDisabled = isEditing
        ? updateTreatment.isPending
        : createTreatment.isPending;

    const isSaving = isEditing ? updateTreatment.isPending : createTreatment.isPending;

    // ============================================================
    // RENDER HELPERS
    // ============================================================

    // ── Selector de tipo (Cards) ──────────────────────────────
    const renderKindSelectorCards = () => {
        if (isEditing) return null;

        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                <button
                    type="button"
                    onClick={() => handleKindChange('CONSULTATION')}
                    className={cn(
                        'flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left',
                        isConsultation
                            ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                            : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50/50'
                    )}
                >
                    <div className={cn(
                        'p-2 rounded-lg shrink-0',
                        isConsultation ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'
                    )}>
                        <UserCheck className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <span className={cn('block font-semibold text-sm', isConsultation ? 'text-blue-900' : 'text-gray-700')}>
                            Solo consulta
                        </span>
                        <span className="text-xs text-gray-500 mt-0.5 block leading-tight">
                            Visita única sin sesiones
                        </span>
                    </div>
                </button>

                <button
                    type="button"
                    onClick={() => handleKindChange('TREATMENT')}
                    className={cn(
                        'flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left',
                        !isConsultation
                            ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200'
                            : 'border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/50'
                    )}
                >
                    <div className={cn(
                        'p-2 rounded-lg shrink-0',
                        !isConsultation ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-500'
                    )}>
                        <ClipboardList className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                        <span className={cn('block font-semibold text-sm', !isConsultation ? 'text-emerald-900' : 'text-gray-700')}>
                            Tratamiento
                        </span>
                        <span className="text-xs text-gray-500 mt-0.5 block leading-tight">
                            Requiere al menos una sesión
                        </span>
                    </div>
                </button>
            </div>
        );
    };

    // ── Selector de paciente ─────────────────────────────────
    const renderPatientSelector = () => (
        <div className="space-y-2 min-w-0">
            <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <User className="h-4 w-4 text-gray-400" />
                <span>Paciente</span>
                <span className="text-red-500">*</span>
            </Label>
            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                <PopoverTrigger asChild>
                    <Button
                        id="treatment-patient-trigger"
                        type="button"
                        variant="outline"
                        role="combobox"
                        disabled={isEditing}
                        className={cn(
                            "w-full min-w-0 justify-between font-normal",
                            !selectedPatientId && "text-muted-foreground",
                            errors.patientId && "border-red-500 focus-visible:ring-red-500",
                            isEditing && "opacity-60 cursor-not-allowed bg-gray-50"
                        )}
                    >
                        {selectedPatientId && selectedPatient ? (
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                                <User className="h-4 w-4 shrink-0" />
                                <span className="truncate">{selectedPatient.fullName}</span>
                                <span className="text-xs text-gray-400 shrink-0">#{selectedPatient.medicalRecordNum}</span>
                            </div>
                        ) : isEditing && treatmentToEdit?.patient ? (
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                                <User className="h-4 w-4 shrink-0" />
                                <span className="truncate">{treatmentToEdit.patient.fullName}</span>
                                <span className="text-xs text-gray-400 shrink-0">#{treatmentToEdit.patient.medicalRecordNum}</span>
                            </div>
                        ) : (
                            <span className="truncate">Buscar paciente...</span>
                        )}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="p-0 w-[400px] max-w-[90vw]" align="start">
                    <Command>
                        <CommandInput
                            placeholder="Buscar paciente..."
                            value={searchTerm}
                            onValueChange={setSearchTerm}
                            className="h-10 !border-0 !ring-0 !outline-none focus:!ring-0 focus:!outline-none focus-visible:!ring-0 focus-visible:!outline-none"
                        />
                        <div
                            className="max-h-[220px] overflow-y-scroll overflow-x-hidden overscroll-contain"
                            onWheel={(e) => e.stopPropagation()}
                            style={{
                                scrollbarWidth: 'thin',
                                WebkitOverflowScrolling: 'touch',
                            }}
                        >
                            {patientsLoading ? (
                                <div className="px-3 py-2 text-sm text-gray-500">
                                    Cargando...
                                </div>
                            ) : patients?.data?.length === 0 ? (
                                <div className="px-3 py-2 text-sm text-gray-500">
                                    No se encontraron pacientes
                                </div>
                            ) : (
                                patients?.data?.map((patient) => (
                                    <div
                                        key={patient.id}
                                        className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-gray-100 min-w-0"
                                        onClick={() => handleSelectPatient(patient.id)}
                                    >
                                        <User className="h-4 w-4 text-gray-400 shrink-0" />
                                        <span className="truncate">{patient.fullName}</span>
                                        <span className="text-xs text-gray-400 shrink-0">
                                            #{patient.medicalRecordNum}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </Command>
                </PopoverContent>
            </Popover>
            {isEditing && (
                <p className="text-xs text-gray-500 flex items-center gap-1">
                    <Lock className="h-3 w-3" />
                    El paciente no se puede modificar.
                </p>
            )}
            {errors.patientId && (
                <div className="flex items-center gap-1.5 mt-1.5 text-sm text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>{errors.patientId.message}</span>
                </div>
            )}
            {isLoadingClinicalHistory && !errors.patientId && (
                <p className="text-xs text-gray-500 flex items-center gap-1.5">
                    <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                    Cargando historia clínica del paciente...
                </p>
            )}
        </div>
    );

    const renderNameField = () => (
        <div className="space-y-2">
            <Label htmlFor="name" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <span>Nombre {isConsultation ? 'de la consulta' : 'del tratamiento'}</span>
                <span className="text-red-500">*</span>
            </Label>
            <Input
                id="treatment-name"
                {...register('name')}
                placeholder={isConsultation ? 'Ej: Consulta general' : 'Ej: Endodoncia Molar 36'}
                className={cn(
                    "w-full",
                    errors.name ? 'border-red-500 focus-visible:ring-red-500' : ''
                )}
            />
            {errors.name && (
                <div className="flex items-center gap-1.5 mt-1.5 text-sm text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>{errors.name.message}</span>
                </div>
            )}
        </div>
    );

    const renderTypeAndSessions = () => (
        <div className={cn('grid gap-4', !isConsultation ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1')}>
            <div className="space-y-2 min-w-0">
                <Label htmlFor="type" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    <span>Categoría</span>
                    <span className="text-red-500">*</span>
                </Label>
                <Select
                    onValueChange={(value) =>
                        setValue('type', value as any, {
                            shouldValidate: true,
                            shouldDirty: true,
                        })
                    }
                    value={watch('type') || 'DIAGNOSIS'}
                >
                    <SelectTrigger
                        id="treatment-type"
                        className={cn(
                            "w-full h-10",
                            errors.type && 'border-red-500 focus-visible:ring-red-500'
                        )}
                    >
                        <SelectValue placeholder="Seleccionar tipo" />
                    </SelectTrigger>
                    <SelectContent
                        side="bottom"
                        position="popper"
                        align="start"
                        sideOffset={4}
                        className="max-h-[280px] w-[var(--radix-select-trigger-width)]"
                    >
                        {treatmentTypes.map((type) => {
                            const Icon = type.icon;
                            return (
                                <SelectItem
                                    key={type.value}
                                    value={type.value}
                                    className="py-2 cursor-pointer"
                                >
                                    <div className="flex items-center gap-2 min-w-0 w-full">
                                        <Icon className="h-4 w-4 text-gray-500 shrink-0" />
                                        <span className="text-sm font-medium truncate">
                                            {type.label}
                                        </span>
                                    </div>
                                </SelectItem>
                            );
                        })}
                    </SelectContent>
                </Select>
                {errors.type && (
                    <div className="flex items-center gap-1.5 mt-1.5 text-sm text-red-600">
                        <AlertCircle className="h-3.5 w-3.5" />
                        <span>{errors.type.message}</span>
                    </div>
                )}
            </div>

            {!isConsultation && (
                <div className="space-y-2 min-w-0">
                    <Label htmlFor="estimatedSessions" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                        <CalendarDays className="h-4 w-4 text-gray-400" />
                        <span>Sesiones estimadas</span>
                        <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="treatment-estimatedSessions"
                        type="number"
                        min={1}
                        {...register('estimatedSessions', { valueAsNumber: true })}
                        placeholder="1"
                        className={cn(
                            "w-full",
                            errors.estimatedSessions ? 'border-red-500 focus-visible:ring-red-500' : ''
                        )}
                    />
                    {errors.estimatedSessions && (
                        <div className="flex items-center gap-1.5 mt-1.5 text-sm text-red-600">
                            <AlertCircle className="h-3.5 w-3.5" />
                            <span>{errors.estimatedSessions.message}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );

    const renderDescription = () => (
        <div className="space-y-2">
            <Label htmlFor="description" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <FileText className="h-4 w-4 text-gray-400" />
                <span>Descripción</span>
                <span className="text-xs text-gray-400">(opcional)</span>
            </Label>
            <Textarea
                id="description"
                {...register('description')}
                placeholder={
                    isConsultation
                        ? 'Motivo de consulta, hallazgos, recomendaciones...'
                        : 'Detalles generales del tratamiento...'
                }
                rows={3}
                className="w-full resize-none"
            />
        </div>
    );

    const renderFirstSessionFields = () => (
        <div className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="firstSessionDate" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    <CalendarDays className="h-4 w-4 text-gray-400" />
                    Fecha de la primera sesión <span className="text-red-500">*</span>
                </Label>
                <Input
                    id="firstSessionDate"
                    type="date"
                    {...register('firstSessionDate')}
                    className={cn(errors.firstSessionDate && 'border-red-500')}
                />
                {errors.firstSessionDate && (
                    <p className="text-sm text-red-500">{errors.firstSessionDate.message}</p>
                )}
            </div>

            <div className="space-y-2">
                <Label htmlFor="firstSessionDescription" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    <FileText className="h-4 w-4 text-gray-400" />
                    Descripción de la sesión <span className="text-red-500">*</span>
                </Label>
                <Textarea
                    id="firstSessionDescription"
                    {...register('firstSessionDescription')}
                    placeholder="Ej: Apertura cameral y conductometría"
                    rows={3}
                    className={cn('w-full resize-none', errors.firstSessionDescription && 'border-red-500')}
                />
                {errors.firstSessionDescription && (
                    <p className="text-sm text-red-500">{errors.firstSessionDescription.message}</p>
                )}
            </div>

            <div className="space-y-2">
                <Label htmlFor="firstSessionProcedures" className="text-sm font-medium text-gray-700">
                    Procedimientos <span className="text-xs text-gray-400">(opcional)</span>
                </Label>
                <Textarea
                    id="firstSessionProcedures"
                    {...register('firstSessionProcedures')}
                    placeholder="Ej: Anestesia local, aislamiento absoluto..."
                    rows={2}
                    className="w-full resize-none"
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="firstSessionNotes" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                    <StickyNote className="h-4 w-4 text-gray-400" />
                    Notas <span className="text-xs text-gray-400">(opcional)</span>
                </Label>
                <Textarea
                    id="firstSessionNotes"
                    {...register('firstSessionNotes')}
                    placeholder="Observaciones..."
                    rows={2}
                    className="w-full resize-none"
                />
            </div>
        </div>
    );

    // ── Pago TRATAMIENTO (con pago inicial) ─────────────────
    const renderTreatmentPaymentFields = () => (
        <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 min-w-0">
                    <Label htmlFor="totalCost" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                        <Coins className="h-4 w-4 text-gray-400" />
                        <span>Costo total (Bs)</span>
                        <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="treatment-totalCost"
                        type="number"
                        step="0.01"
                        {...register('totalCost', { valueAsNumber: true })}
                        placeholder="0.00"
                        className={cn(
                            "w-full",
                            errors.totalCost ? 'border-red-500 focus-visible:ring-red-500' : ''
                        )}
                    />
                    {errors.totalCost && (
                        <div className="flex items-center gap-1.5 mt-1.5 text-sm text-red-600">
                            <AlertCircle className="h-3.5 w-3.5" />
                            <span>{errors.totalCost.message}</span>
                        </div>
                    )}
                </div>

                <div className="space-y-2 min-w-0">
                    <Label htmlFor="discount" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                        <Percent className="h-4 w-4 text-gray-400" />
                        <span>Descuento (Bs)</span>
                        <span className="text-xs text-gray-400">(opcional)</span>
                    </Label>
                    <Input
                        id="treatment-discount"
                        type="number"
                        step="0.01"
                        {...register('discount', { valueAsNumber: true })}
                        placeholder="0.00"
                        className={cn(
                            "w-full",
                            errors.discount ? 'border-red-500 focus-visible:ring-red-500' : ''
                        )}
                    />
                    {discount > 0 && totalCost > 0 && discount > totalCost && (
                        <div className="flex items-center gap-1.5 text-sm text-red-600">
                            <AlertCircle className="h-3.5 w-3.5" />
                            <span>El descuento no puede ser mayor al costo total</span>
                        </div>
                    )}
                </div>
            </div>

            {finalAmount === 0 && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                    <div className="text-xs text-amber-800">
                        <p className="font-medium">Este tratamiento será gratuito</p>
                        <p className="text-amber-700 mt-0.5">
                            Al registrar con costo Bs 0, no se generará un cobro inicial y el tratamiento aparecerá como "Pagado".
                        </p>
                    </div>
                </div>
            )}

            {finalAmount > 0 && (
                <div className="space-y-4">
                    <div className="space-y-2 min-w-0">
                        <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <CreditCard className="h-4 w-4 text-gray-400" />
                            Pago inicial <span className="text-xs text-gray-400">(opcional)</span>
                        </Label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="min-w-0">
                                <Input
                                    id="treatment-paymentAmount"
                                    type="number"
                                    step="0.01"
                                    placeholder="0.00"
                                    value={paymentAmount || ''}
                                    onChange={(e) => {
                                        const rawValue = e.target.value;
                                        if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
                                            const numValue = parseFloat(rawValue);
                                            if (finalAmount > 0 && numValue > finalAmount) {
                                                setValue('paymentAmount', finalAmount);
                                            } else if (!isNaN(numValue) && numValue >= 0) {
                                                setValue('paymentAmount', numValue);
                                            } else if (rawValue === '' || rawValue === '.') {
                                                setValue('paymentAmount', 0);
                                            }
                                        }
                                    }}
                                    onBlur={() => {
                                        if (paymentAmount > 0) {
                                            setValue('paymentAmount', parseFloat(paymentAmount.toFixed(2)));
                                        }
                                    }}
                                    className={cn(
                                        "w-full",
                                        errors.paymentAmount && "border-red-500 focus-visible:ring-red-500",
                                        paymentAmount > finalAmount && finalAmount > 0 && "border-red-500 focus-visible:ring-red-500"
                                    )}
                                />
                                {errors.paymentAmount && (
                                    <div className="flex items-center gap-1.5 mt-1.5 text-sm text-red-600">
                                        <AlertCircle className="h-3.5 w-3.5" />
                                        <span>{errors.paymentAmount.message}</span>
                                    </div>
                                )}
                            </div>
                            <div className="min-w-0">
                                <Select
                                    onValueChange={(value) =>
                                        setValue('paymentMethod', value as any, {
                                            shouldValidate: true,
                                            shouldDirty: true,
                                        })
                                    }
                                    value={paymentMethod || ''}
                                >
                                    <SelectTrigger
                                        id="treatment-paymentMethod"
                                        className={cn(
                                            "w-full h-10 transition-all duration-200",
                                            paymentMethod === 'CASH' && "border-emerald-300 bg-emerald-50/30 text-emerald-900",
                                            paymentMethod === 'TRANSFER' && "border-blue-300 bg-blue-50/30 text-blue-900",
                                            !paymentMethod && "border-gray-200 text-gray-500",
                                            errors.paymentMethod && 'border-red-500 focus-visible:ring-red-500'
                                        )}
                                    >
                                        <SelectValue placeholder="Método" />
                                    </SelectTrigger>
                                    <SelectContent
                                        side="bottom"
                                        position="popper"
                                        align="start"
                                        sideOffset={4}
                                        className="max-h-[280px] w-[var(--radix-select-trigger-width)] rounded-xl shadow-lg border-gray-100 p-1"
                                    >
                                        {paymentMethods.map((method) => {
                                            const isCash = method.value === 'CASH';
                                            const Icon = isCash ? Coins : CreditCard;
                                            return (
                                                <SelectItem
                                                    key={method.value}
                                                    value={method.value}
                                                    className="py-2.5 px-2 cursor-pointer rounded-lg my-0.5 focus:bg-gray-50 transition-colors"
                                                >
                                                    <div className="flex items-center gap-2 min-w-0 w-full">
                                                        <Icon
                                                            className={cn(
                                                                "h-4 w-4 shrink-0",
                                                                isCash ? 'text-emerald-600' : 'text-blue-600'
                                                            )}
                                                        />
                                                        <span className="text-sm font-medium text-gray-700 truncate">
                                                            {method.label}
                                                        </span>
                                                    </div>
                                                </SelectItem>
                                            );
                                        })}
                                    </SelectContent>
                                </Select>
                                {errors.paymentMethod && (
                                    <p className="text-sm text-red-500 mt-1.5">{errors.paymentMethod.message}</p>
                                )}
                            </div>
                        </div>
                        <div className="flex justify-between text-xs">
                            <span className="text-gray-500">Máximo permitido: Bs {finalAmount.toFixed(2)}</span>
                            {paymentAmount > 0 && paymentAmount <= finalAmount && (
                                <span className="text-green-600">✅ Válido</span>
                            )}
                            {paymentAmount > finalAmount && (
                                <span className="text-red-600">❌ Excede el límite</span>
                            )}
                        </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4 space-y-1 text-sm border border-gray-200">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Costo total:</span>
                            <span className="font-medium">Bs {totalCost.toFixed(2)}</span>
                        </div>
                        {discount > 0 && (
                            <div className="flex justify-between text-green-600">
                                <span>Descuento:</span>
                                <span>- Bs {discount.toFixed(2)}</span>
                            </div>
                        )}
                        <div className="flex justify-between font-medium border-t border-gray-200 pt-1">
                            <span>Monto final:</span>
                            <span>Bs {finalAmount.toFixed(2)}</span>
                        </div>
                        {paymentAmount > 0 && (
                            <>
                                <div className="flex justify-between text-blue-600">
                                    <span>Pago inicial:</span>
                                    <span>- Bs {paymentAmount.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between font-semibold">
                                    <span>Saldo pendiente:</span>
                                    <span className={remainingBalance > 0 ? 'text-orange-600' : 'text-green-600'}>
                                        Bs {remainingBalance.toFixed(2)}
                                    </span>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </>
    );

    // ── Pago CONSULTA (sin pago inicial) ─────────────────────
    const renderConsultationPaymentFields = () => (
        <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 min-w-0">
                    <Label htmlFor="totalCost" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                        <Coins className="h-4 w-4 text-gray-400" />
                        <span>Costo de la consulta (Bs)</span>
                        <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="treatment-totalCost"
                        type="number"
                        step="0.01"
                        {...register('totalCost', { valueAsNumber: true })}
                        placeholder="0.00"
                        className={cn(
                            "w-full",
                            errors.totalCost ? 'border-red-500 focus-visible:ring-red-500' : ''
                        )}
                    />
                    {errors.totalCost && (
                        <div className="flex items-center gap-1.5 mt-1.5 text-sm text-red-600">
                            <AlertCircle className="h-3.5 w-3.5" />
                            <span>{errors.totalCost.message}</span>
                        </div>
                    )}
                </div>

                <div className="space-y-2 min-w-0">
                    <Label htmlFor="discount" className="flex items-center gap-2 text-sm font-medium text-gray-700">
                        <Percent className="h-4 w-4 text-gray-400" />
                        <span>Descuento (Bs)</span>
                        <span className="text-xs text-gray-400">(opcional)</span>
                    </Label>
                    <Input
                        id="treatment-discount"
                        type="number"
                        step="0.01"
                        {...register('discount', { valueAsNumber: true })}
                        placeholder="0.00"
                        className={cn(
                            "w-full",
                            errors.discount ? 'border-red-500 focus-visible:ring-red-500' : ''
                        )}
                    />
                    {discount > 0 && totalCost > 0 && discount > totalCost && (
                        <div className="flex items-center gap-1.5 text-sm text-red-600">
                            <AlertCircle className="h-3.5 w-3.5" />
                            <span>El descuento no puede ser mayor al costo total</span>
                        </div>
                    )}
                </div>
            </div>

            {finalAmount > 0 && (
                <div className="bg-gray-50 rounded-lg p-4 space-y-1 text-sm border border-gray-200">
                    <div className="flex justify-between">
                        <span className="text-gray-500">Costo base:</span>
                        <span className="font-medium">Bs {totalCost.toFixed(2)}</span>
                    </div>
                    {discount > 0 && (
                        <div className="flex justify-between text-green-600">
                            <span>Descuento:</span>
                            <span>- Bs {discount.toFixed(2)}</span>
                        </div>
                    )}
                    <div className="flex justify-between font-semibold border-t border-gray-200 pt-1 mt-1 text-base">
                        <span>Total a cobrar:</span>
                        <span className="text-emerald-700">Bs {finalAmount.toFixed(2)}</span>
                    </div>
                </div>
            )}

            {finalAmount === 0 && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                    <div className="text-xs text-amber-800">
                        <p className="font-medium">Consulta sin costo</p>
                        <p className="text-amber-700 mt-0.5">
                            No se registrará ningún cobro por esta consulta y quedará como "Pagado".
                        </p>
                    </div>
                </div>
            )}

            {finalAmount > 0 && (
                <div className="space-y-2">
                    <Label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                        <CreditCard className="h-4 w-4 text-gray-400" />
                        Método de pago <span className="text-red-500">*</span>
                    </Label>
                    <Select
                        onValueChange={(value) =>
                            setValue('paymentMethod', value as any, {
                                shouldValidate: true,
                                shouldDirty: true,
                            })
                        }
                        value={paymentMethod || ''}
                    >
                        <SelectTrigger
                            id="treatment-paymentMethod"
                            className={cn(
                                "w-full h-10 transition-all duration-200",
                                paymentMethod === 'CASH' && "border-emerald-300 bg-emerald-50/30 text-emerald-900",
                                paymentMethod === 'TRANSFER' && "border-blue-300 bg-blue-50/30 text-blue-900",
                                !paymentMethod && "border-gray-200 text-gray-500",
                                errors.paymentMethod && 'border-red-500 focus-visible:ring-red-500'
                            )}
                        >
                            <SelectValue placeholder="Seleccionar método..." />
                        </SelectTrigger>
                        <SelectContent
                            side="bottom"
                            position="popper"
                            align="start"
                            sideOffset={4}
                            className="max-h-[280px] w-[var(--radix-select-trigger-width)] rounded-xl shadow-lg border-gray-100 p-1"
                        >
                            {paymentMethods.map((method) => {
                                const isCash = method.value === 'CASH';
                                const Icon = isCash ? Coins : CreditCard;
                                return (
                                    <SelectItem
                                        key={method.value}
                                        value={method.value}
                                        className="py-2.5 px-2 cursor-pointer rounded-lg my-0.5 focus:bg-gray-50 transition-colors"
                                    >
                                        <div className="flex items-center gap-2 min-w-0 w-full">
                                            <Icon
                                                className={cn(
                                                    "h-4 w-4 shrink-0",
                                                    isCash ? 'text-emerald-600' : 'text-blue-600'
                                                )}
                                            />
                                            <span className="text-sm font-medium text-gray-700 truncate">
                                                {method.label}
                                            </span>
                                        </div>
                                    </SelectItem>
                                );
                            })}
                        </SelectContent>
                    </Select>
                    {errors.paymentMethod && (
                        <p className="text-sm text-red-500 mt-1.5">{errors.paymentMethod.message}</p>
                    )}
                </div>
            )}
        </>
    );

    // ── Body según modo ─────────────────────────────────────
    const renderBody = () => {
        // EDICIÓN: scroll simple (sin tabs)
        if (isEditing) {
            return (
                <div className="space-y-6">
                    {renderPatientSelector()}
                    {renderNameField()}
                    {renderTypeAndSessions()}

                    <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                            <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                            <span className="bg-background px-2 text-muted-foreground">
                                Información financiera
                            </span>
                        </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4 space-y-1.5 text-sm border border-gray-200">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Costo total:</span>
                            <span className="font-medium">Bs {totalCost.toFixed(2)}</span>
                        </div>
                        {discount > 0 && (
                            <div className="flex justify-between text-green-600">
                                <span>Descuento:</span>
                                <span>- Bs {discount.toFixed(2)}</span>
                            </div>
                        )}
                        {discount > 0 && (
                            <div className="flex justify-between font-medium border-t border-gray-200 pt-1.5">
                                <span>Monto final:</span>
                                <span>Bs {finalAmount.toFixed(2)}</span>
                            </div>
                        )}
                        {paymentAmount > 0 && (
                            <>
                                <div className="flex justify-between text-blue-600">
                                    <span>Pago inicial{paymentMethod ? ` (${paymentMethodLabels[paymentMethod]})` : ''}:</span>
                                    <span>- Bs {paymentAmount.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between font-semibold">
                                    <span>Saldo pendiente:</span>
                                    <span className={remainingBalance > 0 ? 'text-orange-600' : 'text-green-600'}>
                                        Bs {remainingBalance.toFixed(2)}
                                    </span>
                                </div>
                            </>
                        )}
                        <div className="mt-2 pt-2 border-t border-gray-200 text-xs text-gray-500 flex items-center gap-1.5">
                            <Lock className="h-3 w-3 shrink-0" />
                            <span>Los datos financieros no se pueden modificar desde edición.</span>
                        </div>
                    </div>

                    {renderDescription()}
                </div>
            );
        }

        // CREACIÓN CONSULTA: 2 tabs
        if (isConsultation) {
            return (
                <Tabs
                    value={activeTab}
                    onValueChange={(v) => setActiveTab(v as FormTab)}
                    className="w-full flex flex-col"
                >
                    <div className="flex justify-center w-full mb-4">
                        <TabsList className="flex flex-row w-full max-w-md h-auto p-1 gap-1 bg-gray-100/80 rounded-xl">
                            <TabsTrigger
                                value="details"
                                className={cn(
                                    'flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs sm:text-sm font-medium relative',
                                    'data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm',
                                )}
                            >
                                <FileText className="h-3.5 w-3.5 shrink-0" />
                                <span>Datos</span>
                                {tabHasError('details') && (
                                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold">
                                        !
                                    </span>
                                )}
                            </TabsTrigger>
                            <TabsTrigger
                                value="payment"
                                className={cn(
                                    'flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs sm:text-sm font-medium relative',
                                    'data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm',
                                )}
                            >
                                <CreditCard className="h-3.5 w-3.5 shrink-0" />
                                <span>Pago</span>
                                <Badge variant="secondary" className="hidden sm:flex text-[9px] h-4 px-1 shrink-0">opc.</Badge>
                                {tabHasError('payment') && (
                                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold">
                                        !
                                    </span>
                                )}
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <div className="w-full">
                        <TabsContent value="details" className="mt-0 space-y-5">
                            {renderPatientSelector()}
                            {renderNameField()}
                            {renderTypeAndSessions()}
                            {renderDescription()}
                        </TabsContent>
                        <TabsContent value="payment" className="mt-0 space-y-5">
                            {renderConsultationPaymentFields()}
                        </TabsContent>
                    </div>
                </Tabs>
            );
        }

        // CREACIÓN TRATAMIENTO: 3 tabs
        return (
            <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as FormTab)}
                className="w-full flex flex-col"
            >
                <div className="flex justify-center w-full mb-4">
                    <TabsList className="flex flex-row w-full max-w-md h-auto p-1 gap-1 bg-gray-100/80 rounded-xl">
                        <TabsTrigger
                            value="details"
                            className={cn(
                                'flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs sm:text-sm font-medium relative',
                                'data-[state=active]:bg-white data-[state=active]:text-emerald-700 data-[state=active]:shadow-sm',
                            )}
                        >
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            <span className="hidden sm:inline">Datos</span>
                            {tabHasError('details') && (
                                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold">
                                    !
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger
                            value="session"
                            className={cn(
                                'flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs sm:text-sm font-medium relative',
                                'data-[state=active]:bg-white data-[state=active]:text-emerald-700 data-[state=active]:shadow-sm',
                            )}
                        >
                            <ClipboardList className="h-3.5 w-3.5 shrink-0" />
                            <span className="hidden sm:inline">1ª Sesión</span>
                            <span className="sm:hidden">Sesión</span>
                            <Badge variant="secondary" className="hidden sm:flex text-[9px] h-4 px-1 shrink-0">1</Badge>
                            {tabHasError('session') && (
                                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold">
                                    !
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger
                            value="payment"
                            className={cn(
                                'flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs sm:text-sm font-medium relative',
                                'data-[state=active]:bg-white data-[state=active]:text-emerald-700 data-[state=active]:shadow-sm',
                            )}
                        >
                            <CreditCard className="h-3.5 w-3.5 shrink-0" />
                            <span className="hidden sm:inline">Pago</span>
                            <span className="sm:hidden">Pago</span>
                            <Badge variant="secondary" className="hidden sm:flex text-[9px] h-4 px-1 shrink-0">opc.</Badge>
                            {tabHasError('payment') && (
                                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold">
                                    !
                                </span>
                            )}
                        </TabsTrigger>
                    </TabsList>
                </div>

                <div className="w-full">
                    <TabsContent value="details" className="mt-0 space-y-5">
                        {renderPatientSelector()}
                        {renderNameField()}
                        {renderTypeAndSessions()}
                        {renderDescription()}
                    </TabsContent>
                    <TabsContent value="session" className="mt-0">
                        {renderFirstSessionFields()}
                    </TabsContent>
                    <TabsContent value="payment" className="mt-0">
                        {renderTreatmentPaymentFields()}
                    </TabsContent>
                </div>
            </Tabs>
        );
    };

    // ── Footer ──────────────────────────────────────────────
    const renderFooter = () => {
        const isLastTab = activeTab === 'payment';
        const canGoNext = isConsultation
            ? activeTab === 'details'
            : (activeTab === 'details' || activeTab === 'session');

        return (
            <div className="border-t bg-white px-4 sm:px-6 py-3 flex items-center justify-between gap-2 shrink-0">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    className="px-4"
                >
                    Cancelar
                </Button>

                <div className="flex gap-2">
                    {!isEditing && activeTab !== 'details' && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handlePrevTab}
                            className="px-3 gap-1"
                        >
                            <ChevronLeft className="h-4 w-4" />
                            <span className="hidden sm:inline">Atrás</span>
                        </Button>
                    )}

                    {!isEditing && canGoNext && (
                        <Button
                            type="button"
                            onClick={handleNextTab}
                            className={cn(
                                "px-4 gap-1 text-white",
                                isConsultation
                                    ? "bg-blue-600 hover:bg-blue-700"
                                    : "bg-emerald-600 hover:bg-emerald-700"
                            )}
                        >
                            <span className="hidden sm:inline">Siguiente</span>
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    )}

                    {(isEditing || isLastTab) && (
                        <Button
                            type="submit"
                            form="treatment-form"
                            disabled={isSubmitDisabled}
                            className="px-8 gap-2 bg-gradient-to-r from-emerald-600 to-green-700 hover:from-emerald-700 hover:to-green-800 text-white shadow-lg shadow-emerald-200/50 hover:shadow-emerald-300/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isSaving ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Guardando...
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="h-4 w-4" />
                                    {isEditing
                                        ? 'Actualizar'
                                        : isConsultation
                                            ? 'Crear consulta'
                                            : 'Crear tratamiento'}
                                </>
                            )}
                        </Button>
                    )}
                </div>
            </div>
        );
    };

    // ============================================================
    // RENDER PRINCIPAL
    // ============================================================
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-full max-w-[95vw] md:max-w-[80vw] lg:max-w-3xl h-[80vh] max-h-[80vh] p-0 gap-0 flex flex-col overflow-hidden">
                {/* Header */}
                <div className="bg-gradient-to-r from-teal-50 to-white border-b px-4 sm:px-6 py-3 shrink-0">
                    <DialogHeader>
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="p-2 bg-teal-100 rounded-xl shrink-0">
                                    <Stethoscope className="h-5 w-5 text-teal-600" />
                                </div>
                                <div className="min-w-0">
                                    <DialogTitle className="text-base sm:text-lg font-bold text-gray-900">
                                        {isEditing
                                            ? `Editar ${isConsultation ? 'consulta' : 'tratamiento'}`
                                            : `Nuevo ${isConsultation ? 'consulta' : 'tratamiento'}`}
                                    </DialogTitle>
                                    <DialogDescription className="text-xs sm:text-sm text-gray-500 truncate hidden sm:block">
                                        {isEditing
                                            ? 'Modifica los datos del registro.'
                                            : isConsultation
                                                ? 'Registra una visita única.'
                                                : 'Completa las 3 secciones.'}
                                    </DialogDescription>
                                </div>
                            </div>
                            {isEditing && (
                                <Badge
                                    variant="outline"
                                    className={cn(
                                        'text-xs gap-1 shrink-0',
                                        isConsultation
                                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200',
                                    )}
                                >
                                    {isConsultation ? <UserCheck className="h-3 w-3" /> : <ClipboardList className="h-3 w-3" />}
                                    {isConsultation ? 'Consulta' : 'Tratamiento'}
                                </Badge>
                            )}
                        </div>
                    </DialogHeader>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
                    <form
                        id="treatment-form"
                        onSubmit={handleSubmit(onSubmit, onError)}
                        className="h-full"
                    >
                        {renderKindSelectorCards()}
                        {renderBody()}
                        <button type="submit" className="hidden" />
                    </form>
                </div>

                {/* Footer */}
                <div className="shrink-0">
                    {renderFooter()}
                </div>
            </DialogContent>

            <ZeroCostConfirmDialog
                open={showZeroCostDialog}
                onOpenChange={(open) => {
                    setShowZeroCostDialog(open);
                    if (!open) setPendingFormData(null);
                }}
                onConfirm={handleConfirmZeroCost}
                treatmentName={pendingFormData?.name}
                isLoading={createTreatment.isPending}
            />
        </Dialog>
    );
}