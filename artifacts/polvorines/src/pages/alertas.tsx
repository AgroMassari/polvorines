import { useListAlerts } from "@workspace/api-client-react";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { 
  AlertCircle, 
  AlertTriangle, 
  Info, 
  ArrowRight,
  ShieldAlert,
  Calendar,
  Package,
  Truck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { fmtDateWithTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function Alertas() {
  const { data: alerts, isLoading } = useListAlerts();

  const groupedAlerts = {
    critical: alerts?.filter(a => a.severity === 'critical') || [],
    warning: alerts?.filter(a => a.severity === 'warning') || [],
    info: alerts?.filter(a => a.severity === 'info') || []
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        {[1, 2, 3].map(i => (
          <div key={i} className="space-y-4">
            <Skeleton className="h-6 w-48" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Centro de Monitoreo y Alertas</h2>
        <p className="text-muted-foreground">Alertas automáticas sobre licencias, stock y vencimientos.</p>
      </div>

      <AlertSection 
        title="Alertas Críticas" 
        alerts={groupedAlerts.critical} 
        severity="critical" 
        icon={ShieldAlert}
        className="border-destructive"
        badgeVariant="destructive"
      />

      <AlertSection 
        title="Advertencias" 
        alerts={groupedAlerts.warning} 
        severity="warning" 
        icon={AlertTriangle}
        className="border-orange-500"
        badgeVariant="secondary"
      />

      <AlertSection 
        title="Informativas" 
        alerts={groupedAlerts.info} 
        severity="info" 
        icon={Info}
        className="border-blue-500"
        badgeVariant="outline"
      />
    </div>
  );
}

function AlertSection({ title, alerts, severity, icon: Icon, className, badgeVariant }: any) {
  if (alerts.length === 0) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Icon className={cn("h-5 w-5", severity === 'critical' ? "text-destructive" : severity === 'warning' ? "text-orange-500" : "text-blue-500")} />
        <h3 className="font-bold text-lg">{title}</h3>
        <Badge variant={badgeVariant}>{alerts.length}</Badge>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {alerts.map((alert: any) => (
          <Card key={alert.id} className={cn("border-l-4", className)}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <Badge variant={badgeVariant} className="text-[10px] uppercase px-1">
                  {alert.category}
                </Badge>
                <span className="text-[10px] text-muted-foreground">
                  {fmtDateWithTime(alert.createdAt.toString())}
                </span>
              </div>
              <CardTitle className="text-sm font-bold mt-2">{alert.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-xs text-foreground/80 mb-4 line-clamp-2">
                {alert.description}
              </CardDescription>
              {alert.relatedId && (
                <Button variant="ghost" size="sm" className="w-full text-[10px] h-8 p-0 hover:bg-muted/50" asChild>
                  <Link href={getRelatedLink(alert.relatedType, alert.relatedId)}>
                    Ver entidad relacionada <ArrowRight className="ml-1 h-3 w-3" />
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function getRelatedLink(type: string, id: string) {
  switch (type) {
    case 'magazine': return `/polvorines/${id}`;
    case 'material': return `/materiales/${id}`;
    case 'transport': return `/transportes`;
    default: return '#';
  }
}
