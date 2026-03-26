import { useEffect, useState } from 'react';
import { useParams, Outlet, useNavigate } from 'react-router-dom';
import { useSidebarStore } from '@/stores/sidebarStore';
import { SubjectSidebar } from '@/components/Sidebar/SubjectSidebar';
import { AppShell } from '@/components/Layout/AppShell';
import { Spinner } from '@/components/Common/Spinner';
import { Alert } from '@/components/Common/Alert';
import apiClient from '@/lib/apiClient';

interface SubjectProgress {
  completed: number;
  total: number;
  percentage: number;
}

export default function SubjectLayout() {
  const { subjectId } = useParams<{ subjectId: string }>();
  const { tree, loading, error, fetchTree } = useSidebarStore();
  const [progress, setProgress] = useState<SubjectProgress | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (subjectId) {
      fetchTree(subjectId);
      apiClient.get(`/progress/subjects/${subjectId}`)
        .then(({ data }) => setProgress(data))
        .catch(() => {});
    }
  }, [subjectId, fetchTree]);

  if (loading) {
    return (
      <AppShell>
        <div className="flex h-[60vh] items-center justify-center">
          <Spinner className="h-6 w-6" />
        </div>
      </AppShell>
    );
  }

  if (error) {
    return (
      <AppShell>
        <div className="container py-8"><Alert message={error} /></div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex flex-1">
        <SubjectSidebar
          tree={tree}
          subjectId={subjectId!}
          progress={progress}
          onVideoClick={(videoId) => navigate(`/subjects/${subjectId}/video/${videoId}`)}
        />
        <div className="flex-1 overflow-auto">
          <Outlet />
        </div>
      </div>
    </AppShell>
  );
}
