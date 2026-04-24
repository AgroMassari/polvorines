import { 
  useListMovements, 
  useListMaterials, 
  useListMagazines, 
  useCreateMovement,
  getListMovementsQueryKey,
  getListMaterialsQueryKey,
  getListMagazinesQueryKey
} from "@workspace/api-client-react";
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
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowRightLeft, Plus, Building2, User, Calendar, Info, Download } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { fmtKg, fmtDateWithTime, MOVEMENT_TYPE } from "@/lib/format";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreateMovementBody as createMovementSchema } from "@workspace/api-zod";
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
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/use-current-user";

export default function Movimientos() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const { isSupervisorOrOficial } = useCurrentUser();
  const { data: movements, isLoading: loadingMovements } = useListMovements({ limit: 50 });

  const handleDownload = () => {
    const url = `${import.meta.env.BASE_URL}api/reports/movements.csv`.replace(/\/+/g, "/");
    window.location.href = url;
  };

  const { data: materials } = useListMaterials();
  const { data: magazines } = useListMagazines();

  const form = useForm({
    resolver: zodResolver(createMovementSchema),
    defaultValues: {
      type: "entry",
      materialId: "",
      quantityKg: 0,
      magazineId: "",
      destinationMagazineId: null,
      performedBy: "",
      reason: "",
      occurredAt: new Date().toISOString()
    }
  });

  const selectedType = form.watch("type");
  const selectedMaterialId = form.watch("materialId");
  
  // Update magazineId when material changes for exit/transfer
  useEffect(() => {
    if ((selectedType === 'exit' || selectedType === 'transfer') && selectedMaterialId) {
      const material = materials?.find(m => m.id === selectedMaterialId);
      if (material) {
        form.setValue("magazineId", material.magazineId);
      }
    }
  }, [selectedType, selectedMaterialId, materials, form]);

  const { mutate: createMovement, isPending: isCreating } = useCreateMovement({
    mutation: {
      onSuccess: () => {
        toast.success("Operación exitosa", {
          description: "El movimiento ha sido registrado."
        });
        queryClient.invalidateQueries({ queryKey: getListMovementsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListMaterialsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListMagazinesQueryKey() });
        setOpen(false);
        form.reset();
      },
      onError: (error: any) => {
        toast.error("Error", {
          description: error.message || "No se pudo registrar el movimiento."
        });
      }
    }
  });

  const onSubmit = (data: any) => {
    createMovement({ data });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Libro de Movimientos</h2>
          <p className="text-muted-foreground">Registro histórico de transacciones de explosivos.</p>
        </div>
        <div className="flex gap-2">
          {isSupervisorOrOficial && (
            <Button variant="outline" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Exportar CSV
            </Button>
          )}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90">
                <Plus className="mr-2 h-4 w-4" /> Registrar Movimiento
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Nuevo Registro de Movimiento</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tipo de Operación</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="entry">Entrada</SelectItem>
                              <SelectItem value="exit">Salida</SelectItem>
                              <SelectItem value="transfer">Transferencia</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="materialId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Material</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Seleccione material" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {materials?.map(m => (
                                <SelectItem key={m.id} value={m.id}>{m.name} (Lote: {m.lotNumber})</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="magazineId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{selectedType === 'entry' ? 'Polvorín Destino' : 'Polvorín Origen'}</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value} disabled={selectedType !== 'entry'}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Seleccione polvorín" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {magazines?.map(m => (
                                <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    {selectedType === 'transfer' && (
                      <FormField
                        control={form.control}
                        name="destinationMagazineId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Polvorín Destino</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ""}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Seleccione polvorín" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {magazines?.filter(m => m.id !== form.getValues("magazineId")).map(m => (
                                  <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    <FormField
                      control={form.control}
                      name="quantityKg"
                      render={({ field }) => (
                        <FormItem className={cn(selectedType !== 'transfer' && "col-span-1")}>
                          <FormLabel>Cantidad (kg)</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="performedBy"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Responsable</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Nombre del responsable" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="occurredAt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fecha y Hora</FormLabel>
                          <FormControl>
                            <Input type="datetime-local" {...field} value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ""} onChange={e => field.onChange(new Date(e.target.value).toISOString())} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="reason"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Motivo / Observaciones</FormLabel>
                        <FormControl>
                          <Input {...field} value={field.value || ""} placeholder="Ej: Voladura sector E-12 o Compra mensual" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <DialogFooter>
                    <Button type="submit" disabled={isCreating}>
                      {isCreating ? "Registrando..." : "Confirmar Movimiento"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Material</TableHead>
              <TableHead className="text-right">Cantidad</TableHead>
              <TableHead>Polvorín (Origen → Destino)</TableHead>
              <TableHead>Responsable</TableHead>
              <TableHead>Motivo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loadingMovements ? (
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                </TableRow>
              ))
            ) : movements?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  No se registraron movimientos.
                </TableCell>
              </TableRow>
            ) : movements?.map((mv) => (
              <TableRow key={mv.id}>
                <TableCell className="text-xs whitespace-nowrap">
                  {fmtDateWithTime(mv.occurredAt.toString())}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={cn(
                    "text-[10px] uppercase font-bold",
                    mv.type === 'entry' ? "text-green-600 border-green-200 bg-green-50" :
                    mv.type === 'exit' ? "text-orange-600 border-orange-200 bg-orange-50" : "text-blue-600 border-blue-200 bg-blue-50"
                  )}>
                    {MOVEMENT_TYPE[mv.type]}
                  </Badge>
                </TableCell>
                <TableCell className="font-medium text-xs">{mv.materialName}</TableCell>
                <TableCell className="text-right font-bold text-xs">{fmtKg(mv.quantityKg)}</TableCell>
                <TableCell className="text-xs">
                  <div className="flex items-center gap-1">
                    <Building2 className="h-3 w-3 text-muted-foreground" />
                    <span>{mv.magazineName}</span>
                    {mv.type === 'transfer' && (
                      <>
                        <span className="text-muted-foreground mx-1">→</span>
                        <span>{mv.destinationMagazineName}</span>
                      </>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3 text-muted-foreground" />
                    {mv.performedBy}
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground italic truncate max-w-[150px]">
                  {mv.reason}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
