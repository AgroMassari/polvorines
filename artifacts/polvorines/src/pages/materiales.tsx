import { 
  useListMaterials, 
  useListMagazines, 
  useCreateMaterial,
  getListMaterialsQueryKey 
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
  Card, 
  CardContent, 
} from "@/components/ui/card";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plus, Package, Search, Filter, Calendar, AlertTriangle, Building2, Download } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Link, useLocation } from "wouter";
import { fmtKg, fmtDate, MATERIAL_TYPE } from "@/lib/format";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreateMaterialBody as createMaterialSchema } from "@workspace/api-zod";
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
import { useCurrentUser } from "@/hooks/use-current-user";

export default function Materiales() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [magazineFilter, setMagazineFilter] = useState("all");
  const { isSupervisorOrOficial } = useCurrentUser();

  const handleDownload = () => {
    const url = `${import.meta.env.BASE_URL}api/reports/inventory.csv`.replace(/\/+/g, "/");
    window.location.href = url;
  };

  const { data: materials, isLoading: loadingMaterials } = useListMaterials({
    magazineId: magazineFilter === "all" ? undefined : magazineFilter,
    search: search || undefined
  });
  const { data: magazines } = useListMagazines();

  const form = useForm({
    resolver: zodResolver(createMaterialSchema),
    defaultValues: {
      lotNumber: "",
      name: "",
      type: "dynamite",
      hazardClass: "",
      quantityKg: 0,
      unitCount: null,
      magazineId: "",
      supplier: "",
      manufactureDate: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      unNumber: "",
      notes: ""
    }
  });

  const { mutate: createMaterial, isPending: isCreating } = useCreateMaterial({
    mutation: {
      onSuccess: () => {
        toast.success("Operación exitosa", {
          description: "El material ha sido registrado correctamente."
        });
        queryClient.invalidateQueries({ queryKey: getListMaterialsQueryKey() });
        setOpen(false);
        form.reset();
      },
      onError: (error: any) => {
        toast.error("Error", {
          description: error.message || "No se pudo registrar el material."
        });
      }
    }
  });

  const onSubmit = (data: any) => {
    createMaterial({ data });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Inventario de Materiales</h2>
          <p className="text-muted-foreground">Monitoreo de explosivos y accesorios en stock.</p>
        </div>
        <div className="flex gap-2">
          {isSupervisorOrOficial && (
            <Button variant="outline" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" /> Exportar Inventario CSV
            </Button>
          )}
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90">
                <Plus className="mr-2 h-4 w-4" /> Nuevo Material
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Registrar Nuevo Material</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre Comercial</FormLabel>
                          <FormControl>
                            <Input placeholder="Ej: Gelignita 65%" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lotNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Número de Lote</FormLabel>
                          <FormControl>
                            <Input placeholder="Ej: L-2024-001" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tipo de Material</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {Object.entries(MATERIAL_TYPE).map(([value, label]) => (
                                <SelectItem key={value} value={value as any}>{label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="magazineId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Polvorín Destino</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="quantityKg"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Peso (kg)</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} onChange={e => field.onChange(parseFloat(e.target.value))} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="hazardClass"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Clase Peligro</FormLabel>
                          <FormControl>
                            <Input placeholder="Ej: 1.1D" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="unNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>N° UN</FormLabel>
                          <FormControl>
                            <Input placeholder="Ej: UN0081" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="supplier"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Proveedor</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="expiresAt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fecha Vencimiento</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} value={field.value ? new Date(field.value).toISOString().split('T')[0] : ""} onChange={e => field.onChange(new Date(e.target.value).toISOString())} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit" disabled={isCreating}>
                      {isCreating ? "Registrando..." : "Registrar Material"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Buscar por nombre o lote..." 
              className="pl-9" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="w-full md:w-64">
            <Select value={magazineFilter} onValueChange={setMagazineFilter}>
              <SelectTrigger>
                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Filtrar por polvorín" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los polvorines</SelectItem>
                {magazines?.map(m => (
                  <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Lote</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Cantidad</TableHead>
              <TableHead>Ubicación</TableHead>
              <TableHead>Vencimiento</TableHead>
              <TableHead>Proveedor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loadingMaterials ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[80px] ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[120px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[122px]" /></TableCell>
                </TableRow>
              ))
            ) : materials?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  No se encontraron materiales.
                </TableCell>
              </TableRow>
            ) : materials?.map((material) => {
              const daysToExpiry = Math.ceil((new Date(material.expiresAt).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              const isNearExpiry = daysToExpiry < 30;
              const isExpired = daysToExpiry <= 0;

              return (
                <TableRow 
                  key={material.id} 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setLocation(`/materiales/${material.id}`)}
                >
                  <TableCell className="font-mono text-xs">{material.lotNumber}</TableCell>
                  <TableCell className="font-medium">{material.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px] uppercase">
                      {MATERIAL_TYPE[material.type]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-bold">{fmtKg(material.quantityKg)}</TableCell>
                  <TableCell>
                    <Link href={`/polvorines/${material.magazineId}`} className="text-primary hover:underline flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <Building2 className="h-3 w-3" /> {material.magazineName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className={cn(isExpired ? "text-destructive font-bold" : isNearExpiry ? "text-orange-500 font-medium" : "")}>
                        {fmtDate(material.expiresAt)}
                      </span>
                      {(isExpired || isNearExpiry) && (
                        <AlertTriangle className={cn("h-3.5 w-3.5", isExpired ? "text-destructive" : "text-orange-500")} />
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{material.supplier}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
