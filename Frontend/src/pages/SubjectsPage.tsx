import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/Layout/AppShell';
import { Spinner } from '@/components/Common/Spinner';
import { Alert } from '@/components/Common/Alert';
import { GlassCard } from '@/components/UI/GlassCard';
import { GradientProgress } from '@/components/UI/GradientProgress';
import apiClient from '@/lib/apiClient';
import { BookOpen } from 'lucide-react';

interface Subject {
  id: string;
  title: string;
  description: string;
  thumbnail?: string;
  videoCount?: number;
  progress?: number;
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    apiClient.get('/subjects')
      .then(({ data }) => setSubjects(data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load subjects'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="container py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold gradient-text">Your Courses</h1>
          <p className="mt-2 text-muted-foreground">Pick up where you left off</p>
        </div>

        {loading && (
          <div className="mt-16 flex justify-center">
            <Spinner className="h-6 w-6" />
          </div>
        )}

        {error && <div className="mt-6"><Alert message={error} /></div>}

        {!loading && !error && subjects.length === 0 && (
          <div className="mt-16 text-center text-muted-foreground">
            <BookOpen className="mx-auto h-12 w-12 mb-3 opacity-50" />
            <p className="text-lg">No courses available yet</p>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => (
            <GlassCard
              key={s.id}
              hover
              onClick={() => navigate(`/subjects/${s.id}`)}
              className="group cursor-pointer"
            >
              {s.thumbnail && (
                <img src={s.thumbnail} alt={s.title} className="mb-4 h-36 w-full rounded-lg object-cover" />
              )}
              <h2 className="font-semibold text-lg text-foreground group-hover:gradient-text transition-all">{s.title}</h2>
              <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2">{s.description}</p>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                  <span>{s.videoCount ?? 0} videos</span>
                  <span className="text-primary font-medium">{s.progress ?? 0}% complete</span>
                </div>
                <GradientProgress value={s.progress ?? 0} />
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
