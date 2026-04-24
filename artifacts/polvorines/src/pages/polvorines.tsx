import { 
  useListMagazines, 
  useCreateMagazine, 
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
import { Plus, Building2, MapPin, Calendar, MoreVertical } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Link, useLocation } from "wouter";
import { fmtKg, fmtDate, MAGAZINE_STATUS } from "@/lib/format";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreateMagazineBody as createMagazineSchema } from "@workspace/api-zod";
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

export default function Polvorines() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data: magazines, isLoading } = useListMagazines();
  
  const form = useForm({
    resolver: zodResolver(createMagazineSchema),
    defaultValues: {
      name: "",
      code: "",
      location: "",
      capacityKg: 0,
      status: "active",
      licenseNumber: "",
      licenseExpiresAt: new Date().toISOString(),
      manager: "",
      notes: ""
    }
  });

  const { mutate: createMagazine, isPending: isCreating } = useCreateMagazine({
    mutation: {
      onSuccess: () => {
        toast.success("Operación exitosa", {
          description: "El polvorín ha sido creado correctamente."
        });
        queryClient.invalidateQueries({ queryKey: getListMagazinesQueryKey() });
        setOpen(false);
        form.reset();
      },
      onError: (error: any) => {
        toast.error("Error", {
          description: error.message || "No se pudo crear el polvorín."
        });
      }
    }
  });

  const onSubmit = (data: any) => {
    createMagazine({ data });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Gestión de Polvorines</h2>
          <p className="text-muted-foreground">Administre las instalaciones y sus capacidades.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" /> Nuevo Polvorín
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Nuevo Polvorín</DialogTitle>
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
                          <Input placeholder="Ej: Polvorín Norte" {...field} />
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
                          <Input placeholder="Ej: PN-01" {...field} />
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
                        <Input placeholder="Coordenadas o dirección" {...field} />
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
                              <SelectValue placeholder="Seleccione un estado" />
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
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="licenseNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>N° de Licencia</FormLabel>
                        <FormControl>
                          <Input {...field} value={field.value || ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="licenseExpiresAt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vencimiento de Licencia</FormLabel>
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
                    {isCreating ? "Guardando..." : "Crear Polvorín"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Código</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="w-[200px]">Capacidad</TableHead>
              <TableHead>Vencimiento Licencia</TableHead>
              <TableHead className="text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                  <TableCell></TableCell>
                </TableRow>
              ))
            ) : magazines?.map((magazine) => {
              const usagePercent = (magazine.usedKg / magazine.capacityKg) * 100;
              const isLicenseExpiringSoon = new Date(magazine.licenseExpiresAt).getTime() - new Date().getTime() < 30 * 24 * 60 * 60 * 1000;
              
              return (
                <TableRow 
                  key={magazine.id} 
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setLocation(`/polvorines/${magazine.id}`)}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-primary" />
                      {magazine.name}
                    </div>
                  </TableCell>
                  <TableCell>{magazine.code}</TableCell>
                  <TableCell>
                    <Badge variant={magazine.status === 'active' ? 'default' : magazine.status === 'maintenance' ? 'secondary' : 'destructive'} className="capitalize">
                      {MAGAZINE_STATUS[magazine.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-muted-foreground uppercase font-bold">
                        <span>{fmtKg(magazine.usedKg)}</span>
                        <span>{Math.round(usagePercent)}%</span>
                      </div>
                      <Progress value={usagePercent} className={cn("h-1.5", usagePercent > 90 ? "[&>div]:bg-destructive" : usagePercent > 70 ? "[&>div]:bg-orange-500" : "")} />
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Calendar className={cn("h-4 w-4", isLicenseExpiringSoon ? "text-destructive" : "text-muted-foreground")} />
                      <span className={cn(isLicenseExpiringSoon && "text-destructive font-medium")}>
                        {fmtDate(magazine.licenseExpiresAt)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
