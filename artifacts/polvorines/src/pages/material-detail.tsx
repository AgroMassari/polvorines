import { 
  useGetMaterial, 
  useGetTraceability 
} from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { 
  Package, 
  MapPin, 
  Calendar, 
  ArrowLeft, 
  History, 
  Truck, 
  ShieldCheck,
  Tag,
  Factory,
  Building2,
  Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { fmtKg, fmtDate, fmtDateWithTime, MATERIAL_TYPE, MOVEMENT_TYPE, TRANSPORT_STATUS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/hooks/use-current-user";

export default function MaterialDetail() {
  const [, params] = useRoute("/materiales/:id");
  const id = params?.id || "";
  const { isSupervisorOrOficial } = useCurrentUser();

  const { data: material, isLoading: loadingMaterial } = useGetMaterial(id);
  const { data: traceability, isLoading: loadingTraceability } = useGetTraceability(id);

  if (loadingMaterial) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-60 col-span-2" />
          <Skeleton className="h-60" />
        </div>
      </div>
    );
  }

  if (!material) return <div>Material no encontrado</div>;

  const handleDownloadTraceability = () => {
    const url = `${import.meta.env.BASE_URL}api/reports/material-traceability/${id}.pdf`.replace(/\/+/g, "/");
    window.location.href = url;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/materiales"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">{material.name}</h2>
              <Badge variant="outline" className="uppercase">{MATERIAL_TYPE[material.type]}</Badge>
            </div>
            <p className="text-muted-foreground font-mono text-sm">Lote: {material.lotNumber}</p>
          </div>
        </div>
        {isSupervisorOrOficial && (
          <Button onClick={handleDownloadTraceability} variant="outline">
            <Download className="mr-2 h-4 w-4" /> Descargar Trazabilidad PDF
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" /> Ficha Técnica y Seguridad
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Clase de Riesgo</p>
                <p className="text-sm font-bold mt-1">{material.hazardClass}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Número UN</p>
                <p className="text-sm font-mono mt-1">{material.unNumber || "No especificado"}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Stock Actual</p>
                <p className="text-sm font-bold mt-1 text-primary">{fmtKg(material.quantityKg)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Proveedor</p>
                <div className="flex items-center gap-1 mt-1 text-sm">
                  <Factory className="h-3 w-3" /> {material.supplier}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Fabricación</p>
                <p className="text-sm mt-1">{fmtDate(material.manufactureDate)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-muted-foreground uppercase">Vencimiento</p>
                <p className={cn(
                  "text-sm mt-1 font-bold",
                  new Date(material.expiresAt) < new Date() ? "text-destructive" : ""
                )}>
                  {fmtDate(material.expiresAt)}
                </p>
              </div>
            </div>
            {material.notes && (
              <div className="mt-6 pt-4 border-t border-border">
                <p className="text-[10px] font-bold text-muted-foreground uppercase mb-1">Observaciones</p>
                <p className="text-xs italic text-muted-foreground">{material.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" /> Ubicación Actual
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-md bg-muted/50 border border-border">
              <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">Polvorín</p>
              <Link href={`/polvorines/${material.magazineId}`} className="text-lg font-bold text-primary hover:underline flex items-center gap-2">
                <Building2 className="h-5 w-5" /> {material.magazineName}
              </Link>
            </div>
            <div className="text-xs text-muted-foreground">
              Ingresado en este polvorín el {fmtDate(material.createdAt.toString())}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <History className="h-4 w-4 text-primary" /> Trazabilidad de Movimientos
          </CardTitle>
          <CardDescription>Historial completo de entradas, salidas y transferencias</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative space-y-0">
            {loadingTraceability ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : traceability?.movements.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">No hay movimientos registrados para este material</div>
            ) : (
              <div className="border-l-2 border-primary/20 ml-2 pl-6 space-y-6">
                {traceability?.movements.map((mv) => (
                  <div key={mv.id} className="relative">
                    <div className={cn(
                      "absolute -left-[31px] top-1 h-2 w-2 rounded-full border-2 border-background",
                      mv.type === 'entry' ? "bg-green-500" :
                      mv.type === 'exit' ? "bg-orange-500" : "bg-blue-500"
                    )} />
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                          {fmtDateWithTime(mv.occurredAt.toString())}
                        </span>
                        <Badge variant="outline" className={cn(
                          "text-[10px] h-5",
                          mv.type === 'entry' ? "text-green-600 border-green-200" :
                          mv.type === 'exit' ? "text-orange-600 border-orange-200" : "text-blue-600 border-blue-200"
                        )}>
                          {MOVEMENT_TYPE[mv.type]}
                        </Badge>
                      </div>
                      <div className="text-sm">
                        <span className="font-bold">{fmtKg(mv.quantityKg)}</span> en <span className="font-medium">{mv.magazineName}</span>
                        {mv.destinationMagazineName && (
                          <> → <span className="font-medium">{mv.destinationMagazineName}</span></>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>Responsable: {mv.performedBy}</span>
                        {mv.reason && <span>Motivo: {mv.reason}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Truck className="h-4 w-4 text-primary" /> Transportes Asociados
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {traceability?.transports.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground text-xs">No hay transportes vinculados a este lote</div>
            ) : (
              traceability?.transports.map((t) => (
                <div key={t.id} className="flex items-center justify-between p-3 rounded-md bg-muted/30 border border-border">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center">
                      <Truck className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-bold">Remito: {t.remitoNumber}</p>
                      <p className="text-[10px] text-muted-foreground uppercase">
                        {t.originMagazineName} → {t.destination}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline" className="text-[10px] mb-1">
                      {TRANSPORT_STATUS[t.status]}
                    </Badge>
                    <p className="text-xs font-bold">{fmtKg(t.quantityKg)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
