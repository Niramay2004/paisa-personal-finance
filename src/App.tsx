import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/components/AuthProvider";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PaisaLayout } from "@/components/PaisaLayout";
import Dashboard from "./pages/Dashboard";
import Spending from "./pages/Spending";
import Goals from "./pages/Goals";
import Cards from "./pages/Cards";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        {/* Temporarily bypass authentication for testing */}
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/*" element={
            <PaisaLayout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/spending" element={<Spending />} />
                <Route path="/goals" element={<Goals />} />
                <Route path="/cards" element={<Cards />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </PaisaLayout>
          } />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
