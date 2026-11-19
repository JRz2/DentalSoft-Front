import { ColumnDef } from '@tanstack/react-table';
import {
    Pencil,
    Trash2,
    Building2,
    Phone,
    MapPin,
    Globe,
    RotateCcw,
    ChevronLeft,
    ChevronRight,
    Mail,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTableShadcn } from '@/components/shared/DataTableShadcn';
import { Clinic } from '@/types/clinic';

interface ClinicTableProps {
    data: Clinic[];
    isLoading?: boolean;
    onEdit: (clinic: Clinic) => void;
    onDelete: (clinic: Clinic) => void;
    onReactivate?: (clinic: Clinic) => void;
    pagination?: {
        currentPage: number;
        totalPages: number;
        totalItems: number;
        itemsPerPage: number;
        onPageChange: (page: number) => void;
    };
}

export function ClinicTable({
    data,
    isLoading,
    onEdit,
    onDelete,
    onReactivate,
    pagination,
}: ClinicTableProps) {
    const columns: ColumnDef<Clinic>[] = [
        {
            accessorKey: 'name',
            header: 'Nombre',
            size: 200,
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="font-medium text-gray-900">
                        {row.getValue('name')}
                    </span>
                </div>
            ),
        },
        {
            accessorKey: 'subdomain',
            header: 'Subdominio',
            size: 150,
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="text-gray-600">
                        {row.getValue('subdomain') || '-'}
                    </span>
                </div>
            ),
        },
        {
            accessorKey: 'phone',
            header: 'Teléfono',
            size: 120,
            cell: ({ row }) => {
                const phone = row.getValue('phone') as string;

                return phone ? (
                    <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 shrink-0 text-gray-400" />
                        <span className="text-gray-600">{phone}</span>
                    </div>
                ) : (
                    <span className="text-gray-400">-</span>
                );
            },
        },
        {
            accessorKey: 'address',
            header: 'Dirección',
            size: 250,
            cell: ({ row }) => {
                const address = row.getValue('address') as string;

                return address ? (
                    <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                        <span className="text-gray-600">{address}</span>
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
                const isActive = row.getValue('isActive') as boolean;

                return isActive ? (
                    <Badge className="rounded-full border border-green-200 bg-green-100 text-green-700">
                        Activo
                    </Badge>
                ) : (
                    <Badge className="rounded-full border border-red-200 bg-red-100 text-red-700">
                        Inactivo
                    </Badge>
                );
            },
        },
        {
            id: 'actions',
            header: 'Acciones',
            size: 120,
            cell: ({ row }) => {
                const clinic = row.original;
                const isActive = clinic.isActive !== false;

                return (
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                                e.stopPropagation();
                                onEdit(clinic);
                            }}
                            className="text-yellow-600 hover:bg-yellow-50 hover:text-yellow-800"
                            title="Editar clínica"
                        >
                            <Pencil className="h-4 w-4" />
                        </Button>

                        {!isActive && onReactivate && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onReactivate(clinic);
                                }}
                                className="text-blue-600 hover:bg-blue-50 hover:text-blue-800"
                                title="Reactivar clínica"
                            >
                                <RotateCcw className="h-4 w-4" />
                            </Button>
                        )}

                        {isActive && (
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete(clinic);
                                }}
                                className="text-red-600 hover:bg-red-50 hover:text-red-800"
                                title="Eliminar clínica"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

    // Loading móvil
    if (isLoading) {
        return (
            <div className="space-y-3 md:hidden">
                {Array.from({ length: 4 }).map((_, index) => (
                    <div
                        key={index}
                        className="animate-pulse rounded-xl border p-4"
                    >
                        <div className="mb-3 flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-gray-200" />
                            <div className="flex-1 space-y-2">
                                <div className="h-4 w-32 rounded bg-gray-200" />
                                <div className="h-3 w-24 rounded bg-gray-200" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <div className="h-3 w-40 rounded bg-gray-200" />
                            <div className="h-3 w-28 rounded bg-gray-200" />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <>
            {/* VISTA MÓVIL */}
            <div className="space-y-3 md:hidden">
                {data.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <Building2 className="mb-3 h-10 w-10 text-gray-300" />
                        <p className="font-medium text-gray-600">
                            No se encontraron clínicas
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                            Prueba con otro término de búsqueda
                        </p>
                    </div>
                ) : (
                    data.map((clinic) => {
                        const isActive = clinic.isActive !== false;

                        return (
                            <div
                                key={clinic.id}
                                className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-sm"
                            >
                                {/* Encabezado */}
                                <div className="flex items-start gap-3">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                                        <Building2 className="h-5 w-5" />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <h3 className="truncate text-sm font-semibold text-gray-900">
                                            {clinic.name}
                                        </h3>

                                        <div className="mt-1 flex flex-wrap items-center gap-2">
                                            {clinic.subdomain && (
                                                <span className="flex items-center gap-1 text-xs text-gray-500">
                                                    <Globe className="h-3 w-3" />
                                                    {clinic.subdomain}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <Badge
                                        className={
                                            isActive
                                                ? 'shrink-0 rounded-full border border-green-200 bg-green-100 text-green-700'
                                                : 'shrink-0 rounded-full border border-red-200 bg-red-100 text-red-700'
                                        }
                                    >
                                        {isActive ? 'Activo' : 'Inactivo'}
                                    </Badge>
                                </div>

                                {/* Información */}
                                <div className="mt-4 space-y-2 border-t border-gray-100 pt-3">
                                    {clinic.email && (
                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                            <Mail className="h-3.5 w-3.5 shrink-0" />
                                            <span className="truncate">
                                                {clinic.email}
                                            </span>
                                        </div>
                                    )}

                                    {clinic.phone && (
                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                            <Phone className="h-3.5 w-3.5 shrink-0" />
                                            <span>{clinic.phone}</span>
                                        </div>
                                    )}

                                    {clinic.address && (
                                        <div className="flex items-start gap-2 text-xs text-gray-500">
                                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                            <span className="line-clamp-2">
                                                {clinic.address}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* Acciones */}
                                <div className="mt-3 flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => onEdit(clinic)}
                                        className="h-8 gap-1.5 text-xs"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                        Editar
                                    </Button>

                                    {!isActive && onReactivate && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => onReactivate(clinic)}
                                            className="h-8 gap-1.5 border-blue-200 text-xs text-blue-600 hover:bg-blue-50"
                                        >
                                            <RotateCcw className="h-3.5 w-3.5" />
                                            Reactivar
                                        </Button>
                                    )}

                                    {isActive && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => onDelete(clinic)}
                                            className="h-8 gap-1.5 border-red-200 text-xs text-red-600 hover:bg-red-50"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            Eliminar
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}

                {/* Paginación móvil */}
                {pagination && pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between border-t pt-4">
                        <p className="text-xs text-gray-500">
                            Página {pagination.currentPage} de {pagination.totalPages}
                        </p>

                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                disabled={pagination.currentPage <= 1}
                                onClick={() =>
                                    pagination.onPageChange(
                                        pagination.currentPage - 1
                                    )
                                }
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>

                            <Button
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                disabled={
                                    pagination.currentPage >= pagination.totalPages
                                }
                                onClick={() =>
                                    pagination.onPageChange(
                                        pagination.currentPage + 1
                                    )
                                }
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* VISTA ESCRITORIO */}
            <div className="hidden md:block">
                <DataTableShadcn
                    columns={columns}
                    data={data}
                    isLoading={isLoading}
                    pagination={pagination}
                />
            </div>
        </>
    );
}