import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthGuard } from "@/components/Auth/AuthGuard";
import LoginPage from "@/pages/auth/LoginPage";
import RegisterPage from "@/pages/auth/RegisterPage";
import SubjectsPage from "@/pages/SubjectsPage";
import SubjectLayout from "@/pages/SubjectLayout";
import SubjectOverview from "@/pages/SubjectOverview";
import VideoPage from "@/pages/VideoPage";
import CourseDetailPage from "@/pages/CourseDetailPage";
import NotFound from "./pages/NotFound.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
          <Route path="/" element={<AuthGuard><SubjectsPage /></AuthGuard>} />
          <Route path="/course/:id" element={<AuthGuard><CourseDetailPage /></AuthGuard>} />
          <Route path="/subjects/:subjectId" element={<AuthGuard><SubjectLayout /></AuthGuard>}>
            <Route index element={<SubjectOverview />} />
            <Route path="video/:videoId" element={<VideoPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
