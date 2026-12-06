import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuthContext } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { Loader2 } from "lucide-react";
import Index from "./pages/Index";
import Landing from "./pages/Landing";
import Clips from "./pages/Clips";
import CreatorProfile from "./pages/CreatorProfile";
import NotFound from "./pages/NotFound";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import CreateDrop from "./pages/drops/CreateDrop";
import DropDetail from "./pages/drops/DropDetail";
import DropsDiscover from "./pages/drops/DropsDiscover";
import DropHighlights from "./pages/drops/DropHighlights";
import LiveList from "./pages/live/LiveList";
import LiveRoom from "./pages/live/LiveRoom";
import ComingSoon from "./pages/ComingSoon";

const queryClient = new QueryClient();

const RootEntry = () => {
  const { isAuthenticated, loading } = useAuthContext();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#080514]">
        <Loader2 className="h-8 w-8 animate-spin text-fuchsia-400" />
      </div>
    );
  }

  return isAuthenticated ? <Index /> : <Landing />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <SonnerToaster position="top-center" richColors closeButton />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Auth routes (public) */}
            <Route path="/auth/login" element={<Login />} />
            <Route path="/auth/signup" element={<Signup />} />
            <Route path="/auth/forgot-password" element={<ForgotPassword />} />
            <Route path="/auth/reset-password" element={<ResetPassword />} />

            {/* Public root shows Landing before sign-in, Index after sign-in */}
            <Route path="/" element={<RootEntry />} />
            <Route path="/clips/:clipId" element={<ProtectedRoute><Clips /></ProtectedRoute>} />
            <Route path="/creator/:profileId" element={<ProtectedRoute><CreatorProfile /></ProtectedRoute>} />
            <Route path="/profile/:username" element={<ProtectedRoute><CreatorProfile /></ProtectedRoute>} />
            <Route path="/drops" element={<ProtectedRoute><DropsDiscover /></ProtectedRoute>} />
            <Route path="/drops/nearby" element={<ProtectedRoute><DropsDiscover /></ProtectedRoute>} />
            <Route path="/drops/new" element={<ProtectedRoute><CreateDrop /></ProtectedRoute>} />
            <Route path="/drops/:id" element={<ProtectedRoute><DropDetail /></ProtectedRoute>} />
            <Route path="/drops/:id/highlights" element={<ProtectedRoute><DropHighlights /></ProtectedRoute>} />
            <Route path="/live" element={<ProtectedRoute><LiveList /></ProtectedRoute>} />
            <Route path="/live/new" element={<ProtectedRoute><LiveRoom /></ProtectedRoute>} />
            <Route path="/live/:id" element={<ProtectedRoute><LiveRoom /></ProtectedRoute>} />
            <Route path="/coming-soon" element={<ProtectedRoute><ComingSoon /></ProtectedRoute>} />

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
