import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
    useUsers,
    useClinics,
    useCreateUser,
    useUpdateUser,
    useDeleteUser,
    useReactivateUser,
    useChangeUserPassword,
} from '@/hooks/useUser';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { UserTable } from '@/components/users/UserTable';
import { UserModal } from '@/components/users/UserModal';
import { DeleteConfirmDialog } from '@/components/patients/DeleteConfirmDialog';
import { SearchBar } from '@/components/shared/SearchBar';
import { ChangePasswordModal } from '@/components/users/ChangePasswordModal';

import {
    UserPlus,
    Users,
    UserCheck,
    Stethoscope,
    ShieldCheck,
} from 'lucide-react';

import { useQueryClient } from '@tanstack/react-query';
import { userKeys } from '@/hooks/useUser';
import { useScrollDirection } from '@/hooks/useScrollDirection';

export function UsersPage() {
    const { user: currentUser } = useAuth();

    const {
        data: users,
        isLoading: usersLoading,
        refetch,
    } = useUsers();

    const {
        data: clinics,
        isLoading: clinicsLoading,
    } = useClinics();

    const createUser = useCreateUser();
    const updateUser = useUpdateUser();
    const deleteUser = useDeleteUser();
    const reactivateUser = useReactivateUser();
    const changeUserPassword = useChangeUserPassword();

    const queryClient = useQueryClient();
    const scrollDirection = useScrollDirection();

    // Estados
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [modalOpen, setModalOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);
    const [selectedUserForPassword, setSelectedUserForPassword] = useState<any>(null);

    // Paginación
    const itemsPerPage = 10;

    // Filtrar usuarios
    const filteredUsers = (users || []).filter((user) => {
        if (!searchTerm) return true;

        const searchLower = searchTerm.toLowerCase();

        return (
            user.name.toLowerCase().includes(searchLower) ||
            user.email.toLowerCase().includes(searchLower) ||
            user.role.toLowerCase().includes(searchLower) ||
            (user.specialty &&
                user.specialty.toLowerCase().includes(searchLower)) ||
            (user.clinic?.name &&
                user.clinic.name.toLowerCase().includes(searchLower))
        );
    });

    // Paginación
    const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

    const paginatedUsers = filteredUsers.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    // Verificar permisos
    if (currentUser?.role !== 'SUPER_ADMIN') {
        return (
            <div className="flex min-h-[60vh] items-center justify-center px-4">
                <Card className="w-full max-w-md text-center p-6 sm:p-8">
                    <p className="text-red-500 font-medium">
                        No tienes permiso para acceder a esta página
                    </p>
                </Card>
            </div>
        );
    }

    // Buscar
    const handleSearch = (value: string) => {
        setSearchTerm(value);
        setCurrentPage(1);
    };

    // Crear usuario
    const handleCreate = () => {
        setIsEditing(false);
        setSelectedUser(null);
        setModalOpen(true);
    };

    // Editar usuario
    const handleEdit = (user: any) => {
        setIsEditing(true);
        setSelectedUser(user);
        setModalOpen(true);
    };

    // Eliminar usuario
    const handleDelete = (user: any) => {
        setSelectedUser(user);
        setDeleteDialogOpen(true);
    };

    // Reactivar usuario
    const handleReactivate = async (user: any) => {
        try {
            await reactivateUser.mutateAsync(user.id);
            refetch();
        } catch (error) {
            console.error('Error al reactivar el usuario:', error);
        }
    };

    // Actualizar lista después de subir foto
    const handlePhotoUploaded = () => {
        queryClient.invalidateQueries({
            queryKey: userKeys.lists(),
        });
        refetch();
    };

    // Cambiar contraseña
    const handleChangePassword = (user: any) => {
        setSelectedUserForPassword(user);
        setChangePasswordModalOpen(true);
    };

    const handleChangePasswordSubmit = async (
        userId: number,
        data: { newPassword: string }
    ) => {
        await changeUserPassword.mutateAsync({
            userId,
            data: {
                newPassword: data.newPassword,
                confirmPassword: data.newPassword,
            },
        });
        refetch();
    };

    // Guardar usuario
    const handleSubmitForm = async (data: any) => {
        try {
            if (isEditing && selectedUser) {
                await updateUser.mutateAsync({
                    id: selectedUser.id,
                    data: {
                        name: data.name,
                        email: data.email,
                        role: data.role,
                        clinicId: data.clinicId
                            ? parseInt(data.clinicId)
                            : undefined,
                        specialty: data.specialty,
                        licenseNumber: data.licenseNumber,
                        phoneNumber: data.phoneNumber,
                    },
                });
            } else {
                await createUser.mutateAsync({
                    name: data.name,
                    email: data.email,
                    password: data.password,
                    role: data.role,
                    clinicId: data.clinicId
                        ? parseInt(data.clinicId)
                        : undefined,
                    specialty: data.specialty,
                    licenseNumber: data.licenseNumber,
                    phoneNumber: data.phoneNumber,
                });
            }

            setModalOpen(false);
        } catch (error) {
            console.error('Error al guardar:', error);
        }
    };

    // Confirmar eliminación
    const handleConfirmDelete = async () => {
        if (selectedUser) {
            await deleteUser.mutateAsync(selectedUser.id);
            setDeleteDialogOpen(false);
            setSelectedUser(null);
        }
    };

    // Loading
    if (usersLoading || clinicsLoading) {
        return (
            <div className="space-y-5 p-1">
                <div className="animate-pulse space-y-4">
                    <div className="h-8 w-40 rounded-lg bg-gray-200" />

                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div
                                key={i}
                                className="h-24 rounded-xl bg-gray-200"
                            />
                        ))}
                    </div>

                    <div className="h-80 rounded-xl bg-gray-200" />
                </div>
            </div>
        );
    }

    const activeUsers = users?.filter((u) => u.isActive !== false).length || 0;
    const doctors = users?.filter((u) => u.role === 'DOCTOR').length || 0;
    const administrators =
        users?.filter(
            (u) => u.role === 'SUPER_ADMIN' || u.role === 'ADMIN'
        ).length || 0;

    return (
        <div className="relative min-w-0 space-y-5 pb-24 sm:space-y-6 sm:pb-6">

            {/* HEADER */}
            <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <h1 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
                        Usuarios
                    </h1>
                    <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                        Gestión de usuarios y roles del sistema
                    </p>
                </div>

                {/* Botón escritorio */}
                <Button
                    onClick={handleCreate}
                    className="hidden shrink-0 gap-2 sm:flex"
                >
                    <UserPlus className="h-4 w-4" />
                    <span>Nuevo Usuario</span>
                </Button>
            </div>

            {/* ESTADÍSTICAS */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">

                {/* Total usuarios */}
                <Card className="min-w-0 overflow-hidden">
                    <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-gray-500 sm:text-sm">
                                Total Usuarios
                            </p>
                            <p className="mt-1 text-xl font-bold text-gray-900 sm:text-2xl">
                                {users?.length || 0}
                            </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 sm:h-11 sm:w-11">
                            <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                    </CardContent>
                </Card>

                {/* Usuarios activos */}
                <Card className="min-w-0 overflow-hidden">
                    <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-gray-500 sm:text-sm">
                                Activos
                            </p>
                            <p className="mt-1 text-xl font-bold text-green-600 sm:text-2xl">
                                {activeUsers}
                            </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-100 text-green-600 sm:h-11 sm:w-11">
                            <UserCheck className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                    </CardContent>
                </Card>

                {/* Doctores */}
                <Card className="min-w-0 overflow-hidden">
                    <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-gray-500 sm:text-sm">
                                Doctores
                            </p>
                            <p className="mt-1 text-xl font-bold text-blue-600 sm:text-2xl">
                                {doctors}
                            </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 sm:h-11 sm:w-11">
                            <Stethoscope className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                    </CardContent>
                </Card>

                {/* Administradores */}
                <Card className="min-w-0 overflow-hidden">
                    <CardContent className="flex items-center justify-between gap-2 p-3 sm:p-4">
                        <div className="min-w-0">
                            <p className="text-[11px] font-medium text-gray-500 sm:text-sm">
                                Administradores
                            </p>
                            <p className="mt-1 text-xl font-bold text-purple-600 sm:text-2xl">
                                {administrators}
                            </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-purple-600 sm:h-11 sm:w-11">
                            <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* LISTADO DE USUARIOS */}
            <Card className="min-w-0 overflow-hidden">
                <CardHeader className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-col gap-1">
                        <CardTitle className="text-base sm:text-lg">
                            Listado de Usuarios
                        </CardTitle>

                        <p className="text-xs text-gray-500">
                            {filteredUsers.length} usuarios encontrados
                        </p>
                    </div>

                    {/* Buscador */}
                    <div className="w-full">
                        <SearchBar
                            onSearch={handleSearch}
                            placeholder="Buscar usuario, email, rol o clínica..."
                            delay={500}
                        />
                    </div>
                </CardHeader>

                <CardContent className="min-w-0 px-2 pb-3 sm:px-4">
                    <UserTable
                        data={paginatedUsers}
                        isLoading={usersLoading}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onReactivate={handleReactivate}
                        onChangePassword={handleChangePassword}
                        currentUserId={currentUser?.id}
                        pagination={{
                            currentPage,
                            totalPages,
                            totalItems: filteredUsers.length,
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
                    <UserPlus className="h-6 w-6" />
                </Button>
            </div>

            {/* MODAL CREAR / EDITAR */}
            <UserModal
                open={modalOpen}
                onOpenChange={setModalOpen}
                onSubmit={handleSubmitForm}
                isLoading={createUser.isPending || updateUser.isPending}
                user={selectedUser}
                clinics={clinics}
                onPhotoUploaded={handlePhotoUploaded}
            />

            {/* CONFIRMAR ELIMINACIÓN */}
            <DeleteConfirmDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                onConfirm={handleConfirmDelete}
                patientName={selectedUser?.name}
                isLoading={deleteUser.isPending}
            />

            {/* CAMBIAR CONTRASEÑA */}
            <ChangePasswordModal
                open={changePasswordModalOpen}
                onOpenChange={setChangePasswordModalOpen}
                userId={selectedUserForPassword?.id}
                userName={selectedUserForPassword?.name}
                onSubmit={handleChangePasswordSubmit}
                isLoading={changeUserPassword.isPending}
            />
        </div>
    );
}