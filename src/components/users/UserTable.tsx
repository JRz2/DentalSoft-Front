import { ColumnDef } from '@tanstack/react-table';
import {
    Pencil, Trash2, Building2, Phone, RotateCcw, Key, Mail, ShieldCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTableShadcn } from '@/components/shared/DataTableShadcn';
import { User } from '@/types/user';
import { PrivateImage } from '@/components/shared/PrivateImage';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';

interface UserTableProps {
    data: User[];
    isLoading?: boolean;
    onEdit: (user: User) => void;
    onDelete: (user: User) => void;
    onReactivate?: (user: User) => void;
    onChangePassword?: (user: User) => void;
    currentUserId?: number;
    pagination?: {
        currentPage: number;
        totalPages: number;
        totalItems: number;
        itemsPerPage: number;
        onPageChange: (page: number) => void;
    };
}

const roleLabels: Record<string, { label: string; color: string }> = {
    SUPER_ADMIN: { label: 'Super Admin', color: 'bg-purple-100 text-purple-700 border-purple-200' },
    ADMIN: { label: 'Administrador', color: 'bg-blue-100 text-blue-700 border-blue-200' },
    DOCTOR: { label: 'Doctor', color: 'bg-green-100 text-green-700 border-green-200' },
    RECEPTIONIST: { label: 'Recepcionista', color: 'bg-amber-100 text-amber-700 border-amber-200' },
};

const getInitials = (name: string) => {
    return name
        .split(' ')
        .map(word => word[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
};

/* ═══════════ MOBILE CARD ═══════════ */

interface UserMobileCardProps {
    user: User;
    currentUserId?: number;
    onEdit: (user: User) => void;
    onDelete: (user: User) => void;
    onReactivate?: (user: User) => void;
    onChangePassword?: (user: User) => void;
}

function UserMobileCard({
    user,
    currentUserId,
    onEdit,
    onDelete,
    onReactivate,
    onChangePassword,
}: UserMobileCardProps) {
    const isActive = user.isActive !== false;
    const isCurrentUser = user.id === currentUserId;
    const role = roleLabels[user.role] || {
        label: user.role,
        color: 'bg-gray-100 text-gray-700 border-gray-200',
    };

    return (
        <div className={cn(
            "bg-white rounded-xl border border-gray-100 p-4",
            "transition-all duration-200 hover:shadow-md",
            "border-l-4",
            isActive ? "border-l-emerald-500" : "border-l-red-400 bg-red-50/20"
        )}>
            {/* Header: avatar + información */}
            <div className="flex items-start gap-3">
                <div className={cn(
                    "h-12 w-12 rounded-full overflow-hidden shrink-0",
                    "border flex items-center justify-center",
                    "bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100"
                )}>
                    {user.photoUrl ? (
                        <PrivateImage
                            imageKey={user.photoUrl}
                            alt={user.name}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <span className="text-xs font-bold text-blue-700">
                            {getInitials(user.name)}
                        </span>
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                            <h3 className={cn(
                                "font-semibold text-sm truncate",
                                isActive ? "text-gray-900" : "text-gray-500"
                            )}>
                                {user.name}
                            </h3>
                            <p className="text-xs text-gray-500 truncate mt-0.5">
                                {user.email}
                            </p>
                        </div>

                        <Badge
                            variant="outline"
                            className={cn(
                                "shrink-0 text-[10px] px-2 py-0.5 rounded-md",
                                isActive
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-red-50 text-red-700 border-red-200"
                            )}
                        >
                            {isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                    </div>

                    {/* Rol */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <Badge variant="outline" className={cn("text-[10px] font-medium", role.color)}>
                            <ShieldCheck className="h-3 w-3 mr-1" />
                            {role.label}
                        </Badge>
                    </div>

                    {/* Información secundaria */}
                    <div className="mt-2.5 space-y-1.5">
                        {user.clinic?.name && (
                            <div className="flex items-center gap-1.5 text-xs text-gray-600 min-w-0">
                                <Building2 className="h-3.5 w-3 text-gray-400 shrink-0" />
                                <span className="truncate">{user.clinic.name}</span>
                            </div>
                        )}

                        {user.phoneNumber && (
                            <div className="flex items-center gap-1.5 text-xs text-gray-600">
                                <Phone className="h-3.5 w-3 text-gray-400 shrink-0" />
                                <span>{user.phoneNumber}</span>
                            </div>
                        )}

                        {user.specialty && (
                            <p className="text-xs text-gray-500 truncate">
                                Especialidad: {user.specialty}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Acciones */}
            <div className="flex items-center justify-end gap-1 mt-3 pt-3 border-t border-gray-100">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onEdit(user)}
                    className="h-9 w-9 text-amber-600 hover:text-amber-800 hover:bg-amber-50"
                    title="Editar usuario"
                >
                    <Pencil className="h-4 w-4" />
                </Button>

                {onChangePassword && !isCurrentUser && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onChangePassword(user)}
                        className="h-9 w-9 text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                        title="Cambiar contraseña"
                    >
                        <Key className="h-4 w-4" />
                    </Button>
                )}

                {!isActive && onReactivate && !isCurrentUser && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onReactivate(user)}
                        className="h-9 w-9 text-green-600 hover:text-green-800 hover:bg-green-50"
                        title="Reactivar usuario"
                    >
                        <RotateCcw className="h-4 w-4" />
                    </Button>
                )}

                {isActive && !isCurrentUser && (
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(user)}
                        className="h-9 w-9 text-red-600 hover:text-red-800 hover:bg-red-50"
                        title="Desactivar usuario"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                )}
            </div>
        </div>
    );
}

/* ═══════════ MAIN COMPONENT ═══════════ */

export function UserTable({
    data,
    isLoading,
    onEdit,
    onDelete,
    onReactivate,
    onChangePassword,
    currentUserId,
    pagination,
}: UserTableProps) {
    const isMobile = useMediaQuery('(max-width: 767px)');

    /* COLUMNAS DESKTOP */
    const columns: ColumnDef<User>[] = [
        {
            accessorKey: 'photoUrl',
            header: 'Foto',
            size: 75,
            cell: ({ row }) => {
                const photoUrl = row.original.photoUrl;
                const fullName = row.original.name;

                return (
                    <div className="h-11 w-11 rounded-full overflow-hidden border border-gray-200 bg-blue-50 flex items-center justify-center shrink-0">
                        {photoUrl ? (
                            <PrivateImage
                                imageKey={photoUrl}
                                alt={fullName}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <span className="text-xs font-bold text-blue-700">
                                {getInitials(fullName)}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            accessorKey: 'name',
            header: 'Nombre',
            size: 200,
            cell: ({ row }) => (
                <div className={cn(
                    "font-medium",
                    row.original.isActive === false ? "text-gray-400" : "text-gray-900"
                )}>
                    {row.original.name}
                </div>
            ),
        },
        {
            accessorKey: 'email',
            header: 'Correo',
            size: 230,
            cell: ({ row }) => (
                <div className="text-gray-600 text-sm">{row.original.email}</div>
            ),
        },
        {
            accessorKey: 'role',
            header: 'Rol',
            size: 140,
            cell: ({ row }) => {
                const config = roleLabels[row.original.role] || {
                    label: row.original.role,
                    color: 'bg-gray-100 text-gray-700',
                };
                return (
                    <Badge variant="outline" className={config.color}>
                        {config.label}
                    </Badge>
                );
            },
        },
        {
            accessorKey: 'clinic',
            header: 'Clínica',
            size: 180,
            cell: ({ row }) => (
                <div className="flex items-center gap-2 min-w-0">
                    <Building2 className="h-4 w-4 text-gray-400 shrink-0" />
                    <span className="text-gray-600 truncate">
                        {row.original.clinic?.name || '-'}
                    </span>
                </div>
            ),
        },
        {
            accessorKey: 'phoneNumber',
            header: 'Teléfono',
            size: 140,
            cell: ({ row }) => {
                const phone = row.original.phoneNumber;
                return phone ? (
                    <div className="flex items-center gap-2 text-gray-600">
                        <Phone className="h-3.5 w-3.5 text-gray-400" />
                        {phone}
                    </div>
                ) : (
                    <span className="text-gray-400">-</span>
                );
            },
        },
        {
            accessorKey: 'isActive',
            header: 'Estado',
            size: 100,
            cell: ({ row }) => {
                const isActive = row.original.isActive !== false;
                return (
                    <Badge variant="outline" className={cn(
                        "rounded-md",
                        isActive
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-red-50 text-red-700 border-red-200"
                    )}>
                        {isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                );
            },
        },
        {
            id: 'actions',
            header: 'Acciones',
            size: 130,
            cell: ({ row }) => {
                const user = row.original;
                const isCurrentUser = user.id === currentUserId;
                const isActive = user.isActive !== false;

                return (
                    <div className="flex items-center justify-end gap-0.5">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                                e.stopPropagation();
                                onEdit(user);
                            }}
                            className="h-8 w-8 text-amber-600 hover:bg-amber-50"
                            title="Editar usuario"
                        >
                            <Pencil className="h-4 w-4" />
                        </Button>

                        {onChangePassword && !isCurrentUser && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onChangePassword(user);
                                }}
                                className="h-8 w-8 text-blue-600 hover:bg-blue-50"
                                title="Cambiar contraseña"
                            >
                                <Key className="h-4 w-4" />
                            </Button>
                        )}

                        {!isActive && onReactivate && !isCurrentUser && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onReactivate(user);
                                }}
                                className="h-8 w-8 text-green-600 hover:bg-green-50"
                                title="Reactivar usuario"
                            >
                                <RotateCcw className="h-4 w-4" />
                            </Button>
                        )}

                        {isActive && !isCurrentUser && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete(user);
                                }}
                                className="h-8 w-8 text-red-600 hover:bg-red-50"
                                title="Desactivar usuario"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

    /* LOADING MOBILE */
    if (isLoading && isMobile) {
        return (
            <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 animate-pulse">
                        <div className="flex gap-3">
                            <div className="h-12 w-12 rounded-full bg-gray-200 shrink-0" />
                            <div className="flex-1 space-y-2">
                                <div className="h-4 bg-gray-200 rounded w-3/4" />
                                <div className="h-3 bg-gray-100 rounded w-1/2" />
                                <div className="h-3 bg-gray-100 rounded w-2/3" />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    /* EMPTY MOBILE */
    if (!data.length && !isLoading && isMobile) {
        return (
            <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
                <div className="mx-auto h-12 w-12 rounded-full bg-gray-50 flex items-center justify-center mb-3">
                    <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-700">No hay usuarios registrados</p>
                <p className="text-xs text-gray-400 mt-1">Los usuarios aparecerán aquí cuando sean creados</p>
            </div>
        );
    }

    /* MOBILE */
    if (isMobile) {
        return (
            <div className="space-y-3">
                {data.map(user => (
                    <UserMobileCard
                        key={user.id}
                        user={user}
                        currentUserId={currentUserId}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onReactivate={onReactivate}
                        onChangePassword={onChangePassword}
                    />
                ))}

                {pagination && pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between bg-white rounded-xl border border-gray-100 p-3 mt-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
                            disabled={pagination.currentPage <= 1}
                        >
                            Anterior
                        </Button>
                        <span className="text-xs text-gray-600 tabular-nums">
                            {pagination.currentPage} / {pagination.totalPages}
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
                            disabled={pagination.currentPage >= pagination.totalPages}
                        >
                            Siguiente
                        </Button>
                    </div>
                )}
            </div>
        );
    }

    /* DESKTOP */
    return (
        <DataTableShadcn
            columns={columns}
            data={data}
            isLoading={isLoading}
            pagination={pagination}
        />
    );
}
