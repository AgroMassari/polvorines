import { 
  useListTransports, 
  useListMagazines, 
  useListMaterials, 
  useCreateTransport, 
  useUpdateTransport,
  useUpdateTransportLocation,
  getListTransportsQueryKey 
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
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { 
  Truck, 
  Plus, 
  MoreVertical, 
  Printer, 
  Navigation, 
  CheckCircle2, 
  XCircle, 
  MapPin, 
  User, 
  Calendar,
  FileText,
  ShieldAlert,
  Building2,
  Download
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Link, useLocation } from "wouter";
import { fmtKg, fmtDateWithTime, TRANSPORT_STATUS } from "@/lib/format";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreateTransportBody as createTransportSchema } from "@workspace/api-zod";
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
import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { useCurrentUser } from "@/hooks/use-current-user";

export default function Transportes() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [remitoOpen, setRemitoOpen] = useState(false);
  const [selectedTransport, setSelectedTransport] = useState<any>(null);
  const { isSupervisorOrOficial } = useCurrentUser();

  const { data: transports, isLoading: loadingTransports } = useListTransports();
  const { data: magazines } = useListMagazines();
  const { data: materials } = useListMaterials();

  const { mutate: updateLocation } = useUpdateTransportLocation({
    mutation: {
      onSuccess: () => {
        toast.success("Ubicación actualizada");
        queryClient.invalidateQueries({ queryKey: getListTransportsQueryKey() });
      }
    }
  });

  const handleUpdateLocation = (id: string) => {
    navigator.geolocation.getCurrentPosition((pos) => {
      updateLocation({
        id,
        data: {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        }
      });
    }, (err) => {
      toast.error("Error al obtener ubicación: " + err.message);
    });
  };

  const handleDownload = () => {
    const url = `${import.meta.env.BASE_URL}api/reports/transports.csv`.replace(/\/+/g, "/");
    window.location.href = url;
  };

  const form = useForm({
    resolver: zodResolver(createTransportSchema),
    defaultValues: {
      originMagazineId: "",
      destination: "",
      materialId: "",
      quantityKg: 0,
      vehiclePlate: "",
      driverName: "",
      driverLicense: "",
      escortInfo: "",
      scheduledAt: new Date().toISOString(),
      notes: ""
    }
  });

  const { mutate: createTransport, isPending: isCreating } = useCreateTransport({
    mutation: {
      onSuccess: () => {
        toast.success("Operación exitosa", {
          description: "El transporte ha sido programado."
        });
        queryClient.invalidateQueries({ queryKey: getListTransportsQueryKey() });
        setOpen(false);
        form.reset();
      },
      onError: (error: any) => {
        toast.error("Error", {
          description: error.message || "No se pudo programar el transporte."
        });
      }
    }
  });

  const { mutate: updateTransport } = useUpdateTransport({
    mutation: {
      onSuccess: () => {
        toast.success("Estado actualizado");
        queryClient.invalidateQueries({ queryKey: getListTransportsQueryKey() });
      },
      onError: (error: any) => {
        toast.error("Error al actualizar estado", {
          description: error.message
        });
      }
    }
  });

  const onSubmit = (data: any) => {
    createTransport({ data });
  };

  const handlePrintRemito = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Hoja de Ruta y Transportes</h2>
          <p className="text-muted-foreground">Control de despacho y seguimiento de vehículos.</p>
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
                <Plus className="mr-2 h-4 w-4" /> Programar Transporte
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px]">
              <DialogHeader>
                <DialogTitle>Programación de Transporte</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="originMagazineId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Origen (Polvorín)</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Seleccione origen" />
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
                    <FormField
                      control={form.control}
                      name="destination"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Destino (Obra/Pozo/Ubicación)</FormLabel>
                          <FormControl>
                            <Input placeholder="Ej: Pozo LC-118 o Frente de obra E-12" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="materialId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Material a Transportar</FormLabel>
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
                    <FormField
                      control={form.control}
                      name="quantityKg"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cantidad (kg)</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="vehiclePlate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Patente Vehículo</FormLabel>
                          <FormControl>
                            <Input placeholder="Ej: AE 422 KM" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="driverName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre Conductor</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="scheduledAt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fecha Programada</FormLabel>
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
                    name="escortInfo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Información de Escolta / Seguridad</FormLabel>
                        <FormControl>
                          <Input placeholder="Ej: Escolta policial: Móvil 14 o Custodia privada" {...field} value={field.value || ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <DialogFooter>
                    <Button type="submit" disabled={isCreating}>
                      {isCreating ? "Programando..." : "Programar Transporte"}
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
              <TableHead>Remito</TableHead>
              <TableHead>Fecha/Hora</TableHead>
              <TableHead>Origen → Destino</TableHead>
              <TableHead>Material</TableHead>
              <TableHead>Vehículo/Chofer</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loadingTransports ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                  <TableCell></TableCell>
                </TableRow>
              ))
            ) : transports?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  No hay transportes programados.
                </TableCell>
              </TableRow>
            ) : transports?.map((t) => (
              <TableRow key={t.id}>
                <TableCell className="font-mono text-xs font-bold">{t.remitoNumber}</TableCell>
                <TableCell className="text-xs">{fmtDateWithTime(t.scheduledAt.toString())}</TableCell>
                <TableCell className="text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Building2 className="h-3 w-3 text-muted-foreground" />
                      <span>{t.originMagazineName}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-primary" />
                      <span className="font-medium">{t.destination}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-xs">
                  <p className="font-medium">{t.materialName}</p>
                  <p className="font-bold text-primary">{fmtKg(t.quantityKg)}</p>
                </TableCell>
                <TableCell className="text-xs">
                  <p className="font-bold">{t.vehiclePlate}</p>
                  <p className="text-muted-foreground flex items-center gap-1">
                    <User className="h-3 w-3" /> {t.driverName}
                  </p>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <Badge className={cn(
                      "text-[10px] uppercase w-fit",
                      t.status === 'scheduled' ? "bg-blue-100 text-blue-700 hover:bg-blue-100" :
                      t.status === 'in_transit' ? "bg-orange-100 text-orange-700 hover:bg-orange-100" :
                      t.status === 'delivered' ? "bg-green-100 text-green-700 hover:bg-green-100" : "bg-red-100 text-red-700 hover:bg-red-100"
                    )}>
                      {TRANSPORT_STATUS[t.status]}
                    </Badge>
                    {t.status === 'in_transit' && t.currentLatitude && (
                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                        <MapPin className="h-3 w-3 text-orange-500" />
                        <span>Actualizado {formatDistanceToNow(new Date(t.locationUpdatedAt!), { addSuffix: true, locale: es })}</span>
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    {t.status === 'in_transit' && (
                      <Button variant="outline" size="sm" className="h-8 px-2" onClick={() => handleUpdateLocation(t.id)}>
                        <Navigation className="h-3 w-3 mr-1" /> GPS
                      </Button>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => {
                          setSelectedTransport(t);
                          setRemitoOpen(true);
                        }}>
                          <FileText className="mr-2 h-4 w-4" /> Ver Remito
                        </DropdownMenuItem>
                        {t.status === 'scheduled' && (
                          <DropdownMenuItem onClick={() => updateTransport({ id: t.id, data: { status: 'in_transit', departedAt: new Date().toISOString() } })}>
                            <Navigation className="mr-2 h-4 w-4 text-orange-600" /> Marcar en tránsito
                          </DropdownMenuItem>
                        )}
                        {t.status === 'in_transit' && (
                          <DropdownMenuItem onClick={() => updateTransport({ id: t.id, data: { status: 'delivered', deliveredAt: new Date().toISOString() } })}>
                            <CheckCircle2 className="mr-2 h-4 w-4 text-green-600" /> Marcar entregado
                          </DropdownMenuItem>
                        )}
                        {(t.status === 'scheduled' || t.status === 'in_transit') && (
                          <DropdownMenuItem onClick={() => updateTransport({ id: t.id, data: { status: 'cancelled' } })}>
                            <XCircle className="mr-2 h-4 w-4 text-red-600" /> Cancelar
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={remitoOpen} onOpenChange={setRemitoOpen}>
        <DialogContent className="max-w-[800px] max-h-[90vh] overflow-y-auto">
          <div id="printable-remito" className="p-8 bg-white text-black font-sans print:p-0 print:m-0">
            {/* Remito Header */}
            <div className="border-b-2 border-black pb-4 mb-6 flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-bold uppercase tracking-tighter">PolvorinControl S.A.</h1>
                <p className="text-xs">Seguridad y Control de Explosivos</p>
                <p className="text-[10px] mt-1">CUIT: 30-71452281-9 • Ingresos Brutos: 901-228145-2</p>
              </div>
              <div className="text-right">
                <div className="border-2 border-black p-2 inline-block">
                  <span className="text-3xl font-bold px-4">R</span>
                </div>
                <p className="text-sm font-bold mt-1">Remito N° {selectedTransport?.remitoNumber}</p>
                <p className="text-xs mt-1">Fecha: {selectedTransport && fmtDateWithTime(selectedTransport.scheduledAt.toString())}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8 text-sm">
              <div className="border border-black p-4">
                <p className="font-bold border-b border-black mb-2 uppercase text-xs">Origen</p>
                <p className="font-bold">{selectedTransport?.originMagazineName}</p>
                <p className="text-xs mt-1">Polvorín de Despacho Autorizado</p>
              </div>
              <div className="border border-black p-4">
                <p className="font-bold border-b border-black mb-2 uppercase text-xs">Destino</p>
                <p className="font-bold">{selectedTransport?.destination}</p>
                <p className="text-xs mt-1">Lugar de Entrega Final</p>
              </div>
            </div>

            <table className="w-full border-collapse border border-black mb-8 text-sm">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-black p-2 text-left">Descripción del Material</th>
                  <th className="border border-black p-2 text-center w-24">Clase</th>
                  <th className="border border-black p-2 text-center w-32">UN N°</th>
                  <th className="border border-black p-2 text-right w-32">Cantidad</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-black p-2 h-20 align-top">
                    <p className="font-bold">{selectedTransport?.materialName}</p>
                    <p className="text-xs italic mt-1">{selectedTransport?.notes || "Sin observaciones adicionales."}</p>
                  </td>
                  <td className="border border-black p-2 text-center align-top">
                    1.1D
                  </td>
                  <td className="border border-black p-2 text-center align-top font-mono">
                    UN0081
                  </td>
                  <td className="border border-black p-2 text-right align-top font-bold">
                    {selectedTransport && fmtKg(selectedTransport.quantityKg)}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-2 gap-8 mb-12 text-sm">
              <div className="space-y-2">
                <p className="font-bold uppercase text-[10px]">Vehículo y Conductor</p>
                <div className="border border-black p-3 space-y-1">
                  <p><strong>Patente:</strong> {selectedTransport?.vehiclePlate}</p>
                  <p><strong>Chofer:</strong> {selectedTransport?.driverName}</p>
                  <p><strong>Licencia:</strong> {selectedTransport?.driverLicense || "S/D"}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="font-bold uppercase text-[10px]">Escolta y Seguridad</p>
                <div className="border border-black p-3 space-y-1">
                  <p><strong>Seguridad:</strong> {selectedTransport?.escortInfo || "Transporte convencional"}</p>
                  <div className="flex items-center gap-1 text-[10px] text-red-600 font-bold mt-2">
                    <ShieldAlert className="h-3 w-3" /> CARGA PELIGROSA - EXPLOSIVOS
                  </div>
                </div>
              </div>
            </div>

            {selectedTransport?.currentLatitude && (
               <div className="mb-12">
                 <p className="font-bold uppercase text-[10px] mb-2">Última Ubicación Conocida</p>
                 <div className="border border-black p-2 h-48 bg-gray-50 flex items-center justify-center relative">
                    <div className="text-center">
                      <MapPin className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                      <p className="text-xs font-mono">{selectedTransport.currentLatitude}, {selectedTransport.currentLongitude}</p>
                      <p className="text-[10px] text-gray-500">Actualizado {formatDistanceToNow(new Date(selectedTransport.locationUpdatedAt), { addSuffix: true, locale: es })}</p>
                      <p className="text-[10px] text-gray-400 mt-2 italic">Mapa interactivo disponible en terminal de control</p>
                    </div>
                 </div>
               </div>
            )}

            <div className="grid grid-cols-3 gap-8 mt-20 text-center">
              <div className="border-t border-black pt-2">
                <p className="text-[10px] uppercase font-bold">Firma Despacho</p>
                <p className="text-[10px] text-gray-500">Responsable de Polvorín</p>
              </div>
              <div className="border-t border-black pt-2">
                <p className="text-[10px] uppercase font-bold">Firma Conductor</p>
                <p className="text-[10px] text-gray-500">DNI: ..............................</p>
              </div>
              <div className="border-t border-black pt-2">
                <p className="text-[10px] uppercase font-bold">Firma Recepción</p>
                <p className="text-[10px] text-gray-500">Aclaración y Fecha</p>
              </div>
            </div>
          </div>
          <DialogFooter className="print:hidden">
            <Button variant="outline" onClick={() => setRemitoOpen(false)}>Cerrar</Button>
            <Button onClick={handlePrintRemito}>
              <Printer className="mr-2 h-4 w-4" /> Imprimir Remito
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-remito, #printable-remito * {
            visibility: visible;
          }
          #printable-remito {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
