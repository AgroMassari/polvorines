import { 
  useGetDashboardSummary, 
  useGetCapacityBreakdown, 
  useGetMaterialByType, 
  useGetRecentActivity, 
  useListAlerts 
} from "@workspace/api-client-react";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { 
  Building2, 
  Weight, 
  Truck, 
  AlertTriangle, 
  AlertCircle, 
  Clock,
  ArrowRight,
  Download
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  Legend
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { fmtKg, fmtDateWithTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { useCurrentUser } from "@/hooks/use-current-user";

const COLORS = ['#f97316', '#1e293b', '#22c55e', '#eab308', '#ef4444', '#6366f1', '#a855f7'];

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary();
  const { data: capacity, isLoading: loadingCapacity } = useGetCapacityBreakdown();
  const { data: materialByType, isLoading: loadingByType } = useGetMaterialByType();
  const { data: recentActivity, isLoading: loadingActivity } = useGetRecentActivity();
  const { data: alerts, isLoading: loadingAlerts } = useListAlerts();
  const { isSupervisorOrOficial } = useCurrentUser();

  const criticalAlerts = alerts?.filter(a => a.severity === 'critical') || [];

  const handleDownloadCompliance = () => {
    const url = `${import.meta.env.BASE_URL}api/reports/compliance.pdf`.replace(/\/+/g, "/");
    window.location.href = url;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Panel de Control</h2>
          <p className="text-muted-foreground">Estado general del sistema y alertas de cumplimiento.</p>
        </div>
        {isSupervisorOrOficial && (
          <Button onClick={handleDownloadCompliance} className="bg-primary hover:bg-primary/90">
            <Download className="mr-2 h-4 w-4" /> Reporte de Cumplimiento (PDF)
          </Button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard 
          title="Polvorines Activos" 
          value={summary?.activeMagazines} 
          icon={Building2} 
          loading={loadingSummary} 
        />
        <KpiCard 
          title="Stock Total" 
          value={summary ? fmtKg(summary.totalMaterialKg) : null} 
          icon={Weight} 
          loading={loadingSummary} 
        />
        <KpiCard 
          title="Transportes en Curso" 
          value={summary?.activeTransports} 
          icon={Truck} 
          loading={loadingSummary} 
        />
        <KpiCard 
          title="Alertas Críticas" 
          value={summary?.criticalAlerts} 
          icon={AlertCircle} 
          variant="destructive"
          loading={loadingSummary} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-medium">Capacidad por Polvorín</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            {loadingCapacity ? (
              <Skeleton className="w-full h-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={capacity} layout="vertical" margin={{ left: 40, right: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                  <XAxis type="number" unit="kg" hide />
                  <YAxis 
                    dataKey="magazineName" 
                    type="category" 
                    width={150} 
                    fontSize={12} 
                    tickLine={false} 
                    axisLine={false} 
                  />
                  <Tooltip 
                    formatter={(value: number) => [fmtKg(value), "Uso"]}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                  />
                  <Bar dataKey="usedKg" fill="#f97316" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Material por Tipo</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            {loadingByType ? (
              <Skeleton className="w-full h-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={materialByType}
                    dataKey="totalKg"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ type }) => type}
                  >
                    {materialByType?.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number) => [fmtKg(value), "Total"]}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-sm font-medium">Actividad Reciente</CardTitle>
              <CardDescription>Últimos movimientos de materiales</CardDescription>
            </div>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loadingActivity ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <div className="space-y-4">
                {recentActivity?.slice(0, 5).map((activity) => (
                  <div key={activity.id} className="flex items-center gap-4 border-b border-border pb-3 last:border-0 last:pb-0">
                    <div className={cn(
                      "p-2 rounded-full",
                      activity.type === 'entry' ? "bg-green-100 text-green-700" :
                      activity.type === 'exit' ? "bg-orange-100 text-orange-700" : "bg-blue-100 text-blue-700"
                    )}>
                      <ArrowRight className={cn(
                        "h-4 w-4",
                        activity.type === 'entry' ? "rotate-180" : 
                        activity.type === 'transfer' ? "" : ""
                      )} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {activity.type === 'entry' ? 'Entrada' : activity.type === 'exit' ? 'Salida' : 'Transferencia'} - {activity.materialName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {activity.magazineName} • {fmtKg(activity.quantityKg)}
                      </p>
                    </div>
                    <div className="text-xs text-muted-foreground text-right">
                      {fmtDateWithTime(activity.occurredAt.toString())}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button variant="ghost" className="w-full mt-4 text-xs" asChild>
              <Link href="/movimientos">Ver todos los movimientos</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className={cn(criticalAlerts.length > 0 && "border-destructive/50")}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 text-destructive">
            <div>
              <CardTitle className="text-sm font-medium">Alertas Críticas</CardTitle>
              <CardDescription>Atención inmediata requerida</CardDescription>
            </div>
            <AlertTriangle className="h-4 w-4" />
          </CardHeader>
          <CardContent>
            {loadingAlerts ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : criticalAlerts.length === 0 ? (
              <div className="h-32 flex items-center justify-center text-muted-foreground text-sm">
                No hay alertas críticas pendientes
              </div>
            ) : (
              <div className="space-y-3">
                {criticalAlerts.map((alert) => (
                  <div key={alert.id} className="flex flex-col gap-1 p-3 rounded-md bg-destructive/5 border border-destructive/10">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-destructive">{alert.title}</span>
                      <Badge variant="destructive" className="text-[10px] uppercase">{alert.category}</Badge>
                    </div>
                    <p className="text-xs text-foreground/80">{alert.description}</p>
                    <Link href="/alertas" className="text-[10px] font-bold text-destructive hover:underline mt-1 flex items-center gap-1">
                      Gestionar alerta <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
            <Button variant="ghost" className="w-full mt-4 text-xs" asChild>
              <Link href="/alertas">Ir al centro de alertas</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KpiCard({ title, value, icon: Icon, loading, variant = 'default' }: { 
  title: string; 
  value: any; 
  icon: any; 
  loading: boolean;
  variant?: 'default' | 'destructive'
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className={cn("h-4 w-4", variant === 'destructive' ? "text-destructive" : "text-primary")} />
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className={cn("text-2xl font-bold", variant === 'destructive' && "text-destructive")}>
            {value ?? 0}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

import { cn } from "@/lib/utils";
