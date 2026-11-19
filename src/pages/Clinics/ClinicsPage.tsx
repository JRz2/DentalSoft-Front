import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';

import {
    useClinics,
    useCreateClinic,
    useUpdateClinic,
    useDeleteClinic,
    useReactivateClinic,
} from '@/hooks/useClinics';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { ClinicTable } from '@/components/clinics/ClinicTable';
import { ClinicModal } from '@/components/clinics/ClinicModal';
import { DeleteConfirmDialog } from '@/components/patients/DeleteConfirmDialog';
import { SearchBar } from '@/components/shared/SearchBar';

import {
    Plus,
    Building2,
    CheckCircle2,
    Mail,
    Image as ImageIcon,
} from 'lucide-react';

import api from '@/services/api';
import { useScrollDirection } from '@/hooks/useScrollDirection';

export function ClinicsPage() {
    const { user: currentUser } = useAuth();

    const { data: clinics, isLoading, refetch } = useClinics();

    const createClinic = useCreateClinic();
    const updateClinic = useUpdateClinic();
    const deleteClinic = useDeleteClinic();
    const reactivateClinic = useReactivateClinic();

    const scrollDirection = useScrollDirection();

    // Estados
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [modalOpen, setModalOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [selectedClinic, setSelectedClinic] = useState<any>(null);
    const [isEditing, setIsEditing] = useState(false);

    // Paginación
    const itemsPerPage = 10;

    // Filtrar clínicas
    const filteredClinics = (clinics || []).filter((clinic) => {
        if (!searchTerm) return true;

        const searchLower = searchTerm.toLowerCase();

        return (
            clinic.name.toLowerCase().includes(searchLower) ||
            (clinic.email &&
                clinic.email.toLowerCase().includes(searchLower)) ||
            (clinic.subdomain &&
                clinic.subdomain.toLowerCase().includes(searchLower)) ||
            (clinic.phone &&
                clinic.phone.toLowerCase().includes(searchLower))
        );
    });

    // Paginación
    const totalPages = Math.ceil(filteredClinics.length / itemsPerPage);

    const paginatedClinics = filteredClinics.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // Permisos
    if (
        currentUser?.role !== 'SUPER_ADMIN' &&
        currentUser?.role !== 'ADMIN'
    ) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center px-4">
                <Card className="w-full max-w-md p-6 text-center sm:p-8">
                    <p className="font-medium text-red-500">
                        No tienes permiso para acceder a esta página
                    </p>
                </Card>
            </div>
        );
    }

    // Buscar
    const handleSearch = (value: string) => {
        setSearchTerm(value);
        if (value.trim() !== '') {
            setCurrentPage(1);
        }
    };

    // Crear clínica
    const handleCreate = () => {
        setIsEditing(false);
        setSelectedClinic(null);
        setModalOpen(true);
    };

    // Editar clínica
    const handleEdit = (clinic: any) => {
        setIsEditing(true);
        setSelectedClinic(clinic);
        setModalOpen(true);
    };

    // Eliminar clínica
    const handleDelete = (clinic: any) => {
        setSelectedClinic(clinic);
        setDeleteDialogOpen(true);
    };

    // Reactivar clínica
    const handleReactivate = async (clinic: any) => {
        try {
            await reactivateClinic.mutateAsync(clinic.id);
            await refetch();
        } catch (error) {
            console.error('Error al reactivar:', error);
        }
    };

    // Guardar clínica
    const handleSubmitForm = async (
        data: any,
        files?: {
            logoFile?: File;
            faviconFile?: File;
        }
    ) => {
        try {
            let logoUrl = data.logoUrl;
            let faviconUrl = data.faviconUrl;

            // Subir imágenes temporales para una nueva clínica
            if (!isEditing && (files?.logoFile || files?.faviconFile)) {
                if (files?.logoFile) {
                    const formDataLogo = new FormData();

                    formDataLogo.append('file', files.logoFile);

                    const logoResponse = await api.post(
                        '/uploads/temp',
                        formDataLogo,
                        {
                            headers: {
                                'Content-Type': 'multipart/form-data',
                            },
                        }
                    );

                    logoUrl = logoResponse.data.fileUrl;
                }

                if (files?.faviconFile) {
                    const formDataFavicon = new FormData();

                    formDataFavicon.append('file', files.faviconFile);

                    const faviconResponse = await api.post(
                        '/uploads/temp',
                        formDataFavicon,
                        {
                            headers: {
                                'Content-Type': 'multipart/form-data',
                            },
                        }
                    );

                    faviconUrl = faviconResponse.data.fileUrl;
                }
            }

            const clinicData = {
                ...data,
                logoUrl,
                faviconUrl,
            };

            if (isEditing && selectedClinic) {
                await updateClinic.mutateAsync({
                    id: selectedClinic.id,
                    data: clinicData,
                });
            } else {
                await createClinic.mutateAsync(clinicData);
            }

            setModalOpen(false);
            await refetch();
        } catch (error) {
            console.error('Error al guardar:', error);
        }
    };

    // Confirmar eliminación
    const handleConfirmDelete = async () => {
        if (selectedClinic) {
            await deleteClinic.mutateAsync(selectedClinic.id);
            setDeleteDialogOpen(false);
            setSelectedClinic(null);
        }
    };

    // Estadísticas
    const totalClinics = clinics?.length || 0;

    const activeClinics =
        clinics?.filter((clinic) => clinic.isActive !== false).length || 0;

    const clinicsWithEmail =
        clinics?.filter((clinic) => !!clinic.email).length || 0;

    const clinicsWithLogo =
        clinics?.filter((clinic) => !!clinic.logoUrl).length || 0;

    // Loading
    if (isLoading) {
        return (
            <div className="space-y-5">
                <div className="animate-pulse space-y-4">
                    <div className="h-8 w-40 rounded-lg bg-gray-200" />

                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div
                                key={index}
                                className="h-24 rounded-xl bg-gray-200"
                            />
                        ))}
                    </div>

                    <div className="h-80 rounded-xl bg-gray-200" />
                </div>
            </div>
        );
    }

    return (
        <div className="relative min-w-0 space-y-5 pb-24 sm:space-y-6 sm:pb-6">

            {/* HEADER */}
            <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
                        Clínicas
                    </h1>

                    <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                        Gestiona todas las clínicas del sistema
                    </p>
                </div>

                {/* Botón escritorio */}
                <Button
                    onClick={handleCreate}
                    className="hidden shrink-0 gap-2 sm:flex"
                >
                    <Plus className="h-4 w-4" />
                    Nueva Clínica
                </Button>
            </div>

            {/* ESTADÍSTICAS */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">

                {/* Total clínicas */}
                <Card className="min-w-0 overflow-hidden">
                    <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-gray-500 sm:text-sm">
                                Total Clínicas
                            </p>

                            <p className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
                                {totalClinics}
                            </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 sm:h-11 sm:w-11">
                            <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                    </CardContent>
                </Card>

                {/* Clínicas activas */}
                <Card className="min-w-0 overflow-hidden">
                    <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-gray-500 sm:text-sm">
                                Clínicas Activas
                            </p>

                            <p className="mt-1 text-xl font-bold text-green-600 sm:text-2xl">
                                {activeClinics}
                            </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-100 text-green-600 sm:h-11 sm:w-11">
                            <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                    </CardContent>
                </Card>

                {/* Clínicas con email */}
                <Card className="min-w-0 overflow-hidden">
                    <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-gray-500 sm:text-sm">
                                Con email
                            </p>

                            <p className="mt-1 text-xl font-bold text-blue-600 sm:text-2xl">
                                {clinicsWithEmail}
                            </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 sm:h-11 sm:w-11">
                            <Mail className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                    </CardContent>
                </Card>

                {/* Clínicas con logo */}
                <Card className="min-w-0 overflow-hidden">
                    <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-gray-500 sm:text-sm">
                                Con logo
                            </p>

                            <p className="mt-1 text-xl font-bold text-purple-600 sm:text-2xl">
                                {clinicsWithLogo}
                            </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-purple-600 sm:h-11 sm:w-11">
                            <ImageIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* LISTADO DE CLÍNICAS */}
            <Card className="min-w-0 overflow-hidden">
                <CardHeader className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-base font-semibold text-gray-900 sm:text-lg">
                            Listado de Clínicas
                        </h2>

                        <p className="text-xs text-gray-500">
                            {filteredClinics.length} clínicas encontradas
                        </p>
                    </div>

                    {/* Buscador */}
                    <div className="w-full">
                        <SearchBar
                            onSearch={handleSearch}
                            placeholder="Buscar por nombre, email, subdominio..."
                            delay={500}
                        />
                    </div>
                </CardHeader>

                <CardContent className="min-w-0 px-2 pb-3 sm:px-4">
                    <ClinicTable
                        data={paginatedClinics}
                        isLoading={isLoading}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onReactivate={handleReactivate}
                        pagination={{
                            currentPage,
                            totalPages,
                            totalItems: filteredClinics.length,
                            itemsPerPage,
                            onPageChange: setCurrentPage,
                        }}
                    />
                </CardContent>
            </Card>


            {/* BOTÓN FLOTANTE MÓVIL */}
            <div
                className={`fixed bottom-[calc(96px+env(safe-area-inset-bottom))] right-5 z-30 transition-all duration-300 lg:hidden ${scrollDirection === 'down'
                    ? 'translate-y-24 opacity-0 pointer-events-none'
                    : 'translate-y-0 opacity-100'
                    }`}
            >
                <Button
                    onClick={handleCreate}
                    size="lg"
                    className="h-14 w-14 rounded-full shadow-lg shadow-primary/30"
                    aria-label="Crear usuario"
                >
                    <Plus className="h-6 w-6" />
                </Button>
            </div>

            {/* MODAL CREAR / EDITAR */}
            <ClinicModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                onSubmit={handleSubmitForm}
                isLoading={createClinic.isPending || updateClinic.isPending}
                clinic={selectedClinic}
                clinicId={selectedClinic?.id}
            />

            {/* CONFIRMAR ELIMINACIÓN */}
            <DeleteConfirmDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                onConfirm={handleConfirmDelete}
                patientName={selectedClinic?.name}
                isLoading={deleteClinic.isPending}
            />
        </div>
    );
}