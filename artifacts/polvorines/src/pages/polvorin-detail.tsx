import { 
  useGetMagazine, 
  useListMaterials, 
  useListMovements, 
  useUpdateMagazine, 
  useDeleteMagazine,
  getGetMagazineQueryKey,
  getListMagazinesQueryKey
} from "@workspace/api-client-react";
import { useRoute, Link, useLocation } from "wouter";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Building2, 
  MapPin, 
  Calendar, 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Package, 
  History,
  AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { fmtKg, fmtDate, fmtDateWithTime, MAGAZINE_STATUS, MATERIAL_TYPE, MOVEMENT_TYPE } from "@/lib/format";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UpdateMagazineBody as updateMagazineSchema } from "@workspace/api-zod";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function PolvorinDetail() {
  const [, params] = useRoute("/polvorines/:id");
  const id = params?.id || "";
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);

  const { data: magazine, isLoading: loadingMagazine } = useGetMagazine(id);
  const { data: materials, isLoading: loadingMaterials } = useListMaterials({ magazineId: id });
  const { data: movements, isLoading: loadingMovements } = useListMovements({ magazineId: id, limit: 10 });

  const form = useForm({
    resolver: zodResolver(updateMagazineSchema),
    values: {
      name: magazine?.name || "",
      code: magazine?.code || "",
      location: magazine?.location || "",
      capacityKg: magazine?.capacityKg || 0,
      status: magazine?.status || "active",
      licenseNumber: magazine?.licenseNumber || "",
      licenseExpiresAt: magazine?.licenseExpiresAt ? new Date(magazine.licenseExpiresAt).toISOString() : new Date().toISOString(),
      manager: magazine?.manager || "",
      notes: magazine?.notes || ""
    }
  });

  const { mutate: updateMagazine, isPending: isUpdating } = useUpdateMagazine({
    mutation: {
      onSuccess: () => {
        toast.success("Operación exitosa", {
          description: "El polvorín ha sido actualizado correctamente."
        });
        queryClient.invalidateQueries({ queryKey: getGetMagazineQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListMagazinesQueryKey() });
        setEditOpen(false);
      },
      onError: (error: any) => {
        toast.error("Error", {
          description: error.message || "No se pudo actualizar el polvorín."
        });
      }
    }
  });

  const { mutate: deleteMagazine, isPending: isDeleting } = useDeleteMagazine({
    mutation: {
      onSuccess: () => {
        toast.success("Operación exitosa", {
          description: "El polvorín ha sido eliminado."
        });
        queryClient.invalidateQueries({ queryKey: getListMagazinesQueryKey() });
        setLocation("/polvorines");
      },
      onError: (error: any) => {
        toast.error("Error", {
          description: error.message || "No se pudo eliminar el polvorín."
        });
      }
    }
  });

  const onSubmit = (data: any) => {
    updateMagazine({ id, data });
  };

  if (loadingMagazine) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-40 col-span-2" />
          <Skeleton className="h-40" />
        </div>
      </div>
    );
  }

  if (!magazine) return <div>Polvorín no encontrado</div>;

  const usagePercent = (magazine.usedKg / magazine.capacityKg) * 100;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/polvorines"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">{magazine.name}</h2>
              <Badge variant={magazine.status === 'active' ? 'default' : magazine.status === 'maintenance' ? 'secondary' : 'destructive'}>
                {MAGAZINE_STATUS[magazine.status]}
              </Badge>
            </div>
            <p className="text-muted-foreground font-mono text-sm">{magazine.code}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger asChild>
              <Button variant="outline"><Edit className="mr-2 h-4 w-4" /> Editar</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Editar Polvorín</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Código</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Ubicación</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="capacityKg"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Capacidad (kg)</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Estado</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="active">Activo</SelectItem>
                              <SelectItem value="maintenance">Mantenimiento</SelectItem>
                              <SelectItem value="inactive">Inactivo</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={isUpdating}>
                      {isUpdating ? "Guardando..." : "Guardar Cambios"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive"><Trash2 className="mr-2 h-4 w-4" /> Eliminar</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Está absolutamente seguro?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta acción no se puede deshacer. Esto eliminará permanentemente el polvorín
                  y todos los registros asociados de la base de datos.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction 
                  className="bg-destructive text-destructive-foreground"
                  onClick={() => deleteMagazine({ id })}
                  disabled={isDeleting}
                >
                  {isDeleting ? "Eliminando..." : "Eliminar Polvorín"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" /> Información General
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase">Ubicación</p>
                <p className="text-sm">{magazine.location}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase">Responsable</p>
                <p className="text-sm">{magazine.manager || "No asignado"}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs font-bold text-muted-foreground uppercase">Notas</p>
                <p className="text-sm">{magazine.notes || "Sin notas adicionales"}</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-xs font-bold text-muted-foreground uppercase">Uso de Capacidad</p>
                  <p className="text-2xl font-bold">{fmtKg(magazine.usedKg)} / {fmtKg(magazine.capacityKg)}</p>
                </div>
                <span className={cn("text-lg font-bold", usagePercent > 90 ? "text-destructive" : usagePercent > 70 ? "text-orange-500" : "text-primary")}>
                  {Math.round(usagePercent)}%
                </span>
              </div>
              <Progress value={usagePercent} className={cn("h-3", usagePercent > 90 ? "[&>div]:bg-destructive" : usagePercent > 70 ? "[&>div]:bg-orange-500" : "")} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" /> Licencia y Habilitación
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase">Número de Licencia</p>
              <p className="text-sm font-mono">{magazine.licenseNumber || "N/A"}</p>
            </div>
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase">Vencimiento</p>
              <p className="text-sm font-medium flex items-center gap-2">
                {fmtDate(magazine.licenseExpiresAt)}
                {new Date(magazine.licenseExpiresAt).getTime() < new Date().getTime() && (
                  <Badge variant="destructive">Vencida</Badge>
                )}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" /> Materiales Contenidos
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/materiales?magazineId=${id}`}>Ver todos</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Material</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingMaterials ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-10 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : materials?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="text-center text-muted-foreground py-4 text-xs">
                      Sin materiales en stock
                    </TableCell>
                  </TableRow>
                ) : materials?.map(mat => (
                  <TableRow key={mat.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setLocation(`/materiales/${mat.id}`)}>
                    <TableCell>
                      <div className="font-medium text-xs">{mat.name}</div>
                      <div className="text-[10px] text-muted-foreground uppercase">{MATERIAL_TYPE[mat.type]}</div>
                    </TableCell>
                    <TableCell className="text-right font-bold text-xs">{fmtKg(mat.quantityKg)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <History className="h-4 w-4 text-primary" /> Últimos Movimientos
            </CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href={`/movimientos?magazineId=${id}`}>Ver todos</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {loadingMovements ? (
                Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
              ) : movements?.length === 0 ? (
                <div className="text-center text-muted-foreground py-4 text-xs">Sin movimientos recientes</div>
              ) : movements?.map(mv => (
                <div key={mv.id} className="flex items-center justify-between text-xs border-b border-border pb-2 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={cn(
                      "text-[10px] px-1 h-5",
                      mv.type === 'entry' ? "border-green-500 text-green-600" :
                      mv.type === 'exit' ? "border-orange-500 text-orange-600" : "border-blue-500 text-blue-600"
                    )}>
                      {MOVEMENT_TYPE[mv.type][0]}
                    </Badge>
                    <div>
                      <p className="font-medium">{mv.materialName}</p>
                      <p className="text-[10px] text-muted-foreground">{fmtDateWithTime(mv.occurredAt.toString())}</p>
                    </div>
                  </div>
                  <p className="font-bold">{fmtKg(mv.quantityKg)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
