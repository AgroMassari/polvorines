import {
  useListUsers,
  useUpdateUserRole,
  getListUsersQueryKey,
  getGetAuthMeQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useUser } from "@clerk/react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ShieldAlert, UserCog } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Usuarios() {
  const { isOficial, isLoading: loadingAuth } = useCurrentUser();
  const { user: clerkUser } = useUser();
  const queryClient = useQueryClient();
  const { data: users, isLoading: loadingUsers, error: usersError } = useListUsers({
    query: {
      enabled: isOficial,
      queryKey: getListUsersQueryKey(),
    },
  });

  const { mutate: updateRole, isPending: updating } = useUpdateUserRole({
    mutation: {
      onSuccess: async (_data, variables) => {
        await queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        if (variables.id === clerkUser?.id) {
          await queryClient.invalidateQueries({ queryKey: getGetAuthMeQueryKey() });
          await clerkUser?.reload();
        }
        toast.success("Rol actualizado correctamente");
      },
      onError: (err: any) => {
        toast.error(err?.message ?? "Error al actualizar el rol");
      },
    },
  });

  if (loadingAuth || loadingUsers) {
    return <div className="flex items-center justify-center h-64">Cargando usuarios...</div>;
  }

  if (isOficial && usersError) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive" />
        <h2 className="text-2xl font-bold">No se pudo cargar la lista</h2>
        <p className="text-muted-foreground max-w-md">
          {(usersError as any)?.message ?? "Error al consultar el servicio de usuarios."}
        </p>
      </div>
    );
  }

  if (!isOficial) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4 text-center">
        <ShieldAlert className="h-16 w-16 text-destructive" />
        <h2 className="text-2xl font-bold">Acceso Denegado</h2>
        <p className="text-muted-foreground max-w-md">
          No tenés los permisos necesarios para gestionar usuarios. Solo el Oficial de Cumplimiento puede realizar esta acción.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Gestión de Usuarios</h2>
          <p className="text-muted-foreground">Administrá los roles y accesos del sistema.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-primary" />
            Usuarios Registrados
          </CardTitle>
        </CardHeader>
        <CardContent>
          {users?.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No se encontraron usuarios.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Rol Actual</TableHead>
                  <TableHead className="w-[200px]">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Badge variant={
                        user.role === 'oficial' ? 'destructive' : 
                        user.role === 'supervisor' ? 'default' : 'secondary'
                      }>
                        {user.role.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={user.role}
                        disabled={updating}
                        onValueChange={(val) => {
                          if (val !== user.role) {
                            updateRole({
                              id: user.id,
                              data: { role: val as any },
                            });
                          }
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Cambiar rol" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="operario">Operario</SelectItem>
                          <SelectItem value="supervisor">Supervisor</SelectItem>
                          <SelectItem value="oficial">Oficial</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
