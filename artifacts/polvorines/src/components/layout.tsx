import { Link, useLocation } from "wouter";
import {
  Building2,
  Package,
  ArrowRightLeft,
  Truck,
  BellRing,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  AlertCircle,
  AlertTriangle,
  Info,
  UserCog,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useUser, useClerk } from "@clerk/react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useListAlerts } from "@workspace/api-client-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/polvorines", label: "Polvorines", icon: Building2 },
  { href: "/materiales", label: "Materiales", icon: Package },
  { href: "/movimientos", label: "Movimientos", icon: ArrowRightLeft },
  { href: "/transportes", label: "Transportes", icon: Truck },
  { href: "/alertas", label: "Alertas", icon: BellRing },
];

const ROLE_LABELS: Record<string, string> = {
  operario: "Operario",
  supervisor: "Supervisor",
  oficial: "Oficial de Cumplimiento"
};

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const { isOficial } = useCurrentUser();
  const { data: alerts } = useListAlerts();
  const allAlerts = alerts ?? [];
  const criticalCount = allAlerts.filter((a) => a.severity === "critical").length;
  const warningCount = allAlerts.filter((a) => a.severity === "warning").length;
  const totalAlerts = allAlerts.length;

  const navItems = [...NAV_ITEMS];
  if (isOficial) {
    navItems.push({ href: "/usuarios", label: "Usuarios", icon: Users });
  }

  const userRole = (user?.publicMetadata?.role as string) || "operario";
  const initials = [user?.firstName, user?.lastName].filter(Boolean).map(n => n?.[0]).join("") || user?.username?.[0] || "U";

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      <aside className="w-64 border-r border-border bg-sidebar flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-primary rounded-md flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg leading-none">P</span>
            </div>
            <span className="font-bold text-lg text-sidebar-foreground tracking-tight">PolvorinControl</span>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-sidebar-primary text-sidebar-primary-foreground" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-sidebar-border">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-3 w-full p-2 rounded-md hover:bg-sidebar-accent transition-colors text-left">
                <div className="h-8 w-8 rounded-full bg-sidebar-accent flex items-center justify-center text-sidebar-foreground border border-sidebar-border">
                  {initials}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-medium text-sidebar-foreground truncate">
                    {user?.fullName || user?.username || "Usuario"}
                  </span>
                  <span className="text-xs text-sidebar-foreground/70 truncate">
                    {ROLE_LABELS[userRole]}
                  </span>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Mi Cuenta</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => signOut()}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Cerrar sesión</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-border bg-card flex items-center px-6 justify-between shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold text-foreground">
              {navItems.find(i => location === i.href || (i.href !== "/" && location.startsWith(i.href)))?.label || "Panel de Control"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="relative text-muted-foreground hover:text-foreground"
                  data-testid="button-notifications"
                >
                  <BellRing className="h-4 w-4" />
                  {totalAlerts > 0 && (
                    <span
                      className={cn(
                        "absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white",
                        criticalCount > 0 ? "bg-destructive" : "bg-amber-500",
                      )}
                    >
                      {totalAlerts > 9 ? "9+" : totalAlerts}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>Notificaciones</span>
                  {totalAlerts > 0 && (
                    <span className="text-xs font-normal text-muted-foreground">
                      {criticalCount} crítica{criticalCount !== 1 ? "s" : ""} · {warningCount} aviso{warningCount !== 1 ? "s" : ""}
                    </span>
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {totalAlerts === 0 ? (
                  <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                    No hay alertas activas
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto">
                    {allAlerts.slice(0, 8).map((a) => {
                      const Icon =
                        a.severity === "critical"
                          ? AlertCircle
                          : a.severity === "warning"
                            ? AlertTriangle
                            : Info;
                      const color =
                        a.severity === "critical"
                          ? "text-destructive"
                          : a.severity === "warning"
                            ? "text-amber-500"
                            : "text-blue-500";
                      return (
                        <div
                          key={a.id}
                          className="flex gap-2 px-3 py-2 hover:bg-accent text-sm"
                        >
                          <Icon className={cn("h-4 w-4 mt-0.5 shrink-0", color)} />
                          <div className="min-w-0">
                            <div className="font-medium text-foreground truncate">{a.title}</div>
                            <div className="text-xs text-muted-foreground line-clamp-2">{a.message}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/alertas" className="cursor-pointer w-full">
                    Ver todas las alertas
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="text-muted-foreground hover:text-foreground"
                  data-testid="button-settings"
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Configuración</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => openUserProfile()}>
                  <UserCog className="mr-2 h-4 w-4" />
                  <span>Mi perfil</span>
                </DropdownMenuItem>
                {isOficial && (
                  <DropdownMenuItem asChild>
                    <Link href="/usuarios" className="cursor-pointer">
                      <Users className="mr-2 h-4 w-4" />
                      <span>Gestionar usuarios</span>
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => signOut()}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Cerrar sesión</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-6 bg-muted/20">
          <div className="mx-auto w-full max-w-6xl">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}