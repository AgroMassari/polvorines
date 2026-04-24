import { useEffect, useRef } from "react";
import { Switch, Route, Redirect, useLocation, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from '@clerk/react';
import { shadcn } from '@clerk/themes';
import { esES } from "@clerk/localizations";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import Polvorines from "@/pages/polvorines";
import PolvorinDetail from "@/pages/polvorin-detail";
import Materiales from "@/pages/materiales";
import MaterialDetail from "@/pages/material-detail";
import Movimientos from "@/pages/movimientos";
import Transportes from "@/pages/transportes";
import Alertas from "@/pages/alertas";
import Usuarios from "@/pages/usuarios";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#f97316",
    colorBackground: "#1e293b",
    colorForeground: "#f8fafc",
    colorMutedForeground: "#94a3b8",
    colorInput: "#0f172a",
    colorInputForeground: "#f8fafc",
    colorNeutral: "#334155",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "bg-[#1e293b] rounded-2xl w-[440px] max-w-full overflow-hidden border border-[#334155]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-[#f8fafc]",
    headerSubtitle: "text-[#94a3b8]",
    socialButtonsBlockButtonText: "text-[#f8fafc]",
    formFieldLabel: "text-[#f8fafc]",
    footerActionLink: "text-[#f97316] hover:text-[#fb923c]",
    footerActionText: "text-[#94a3b8]",
    dividerText: "text-[#94a3b8]",
    formButtonPrimary: "bg-[#f97316] hover:bg-[#ea580c] text-white",
  },
};

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#0f172a] px-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#0f172a] px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/" />
      </Show>
      <Show when="signed-out">
        <Redirect to="/sign-in" />
      </Show>
    </>
  );
}

function ProtectedRoutes() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/polvorines" component={Polvorines} />
        <Route path="/polvorines/:id" component={PolvorinDetail} />
        <Route path="/materiales" component={Materiales} />
        <Route path="/materiales/:id" component={MaterialDetail} />
        <Route path="/movimientos" component={Movimientos} />
        <Route path="/transportes" component={Transportes} />
        <Route path="/alertas" component={Alertas} />
        <Route path="/usuarios" component={Usuarios} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/*?">
        <Show when="signed-in">
          <ProtectedRoutes />
        </Show>
        <Show when="signed-out">
          <Redirect to="/sign-in" />
        </Show>
      </Route>
    </Switch>
  );
}

function App() {
  const [, setLocation] = useLocation();

  if (!clerkPubKey) {
    return <div>Error: VITE_CLERK_PUBLISHABLE_KEY missing</div>;
  }

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      localization={esES}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ClerkQueryClientCacheInvalidator />
          <WouterRouter base={basePath}>
            <Router />
          </WouterRouter>
          <Toaster position="top-right" closeButton richColors />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

export default App;
