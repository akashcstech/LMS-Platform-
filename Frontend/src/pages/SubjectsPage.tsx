import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/Layout/AppShell';
import { Spinner } from '@/components/Common/Spinner';
import { Alert } from '@/components/Common/Alert';
import { GlassCard } from '@/components/UI/GlassCard';
import { GradientProgress } from '@/components/UI/GradientProgress';
import { GradientButton } from '@/components/UI/GradientButton';
import apiClient from '@/lib/apiClient';
import { BookOpen, Clock, PlayCircle, User } from 'lucide-react';

interface Subject {
  id: string;
  title: string;
  description: string;
  thumbnail?: string;
  instructorName?: string;
  videoCount?: number;
  totalLessons?: number;
  duration?: string;
  enrolled?: boolean;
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

  const enrollCourse = async (courseId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    // Optimistic UI update
    setSubjects((prev) =>
      prev.map((course) =>
        course.id === courseId ? { ...course, enrolled: true } : course
      )
    );

    try {
      await apiClient.post(`/courses/${courseId}/enroll`);
      navigate(`/course/${courseId}`);
    } catch (err) {
      // Rollback on failure
      setSubjects((prev) =>
        prev.map((course) =>
          course.id === courseId ? { ...course, enrolled: false } : course
        )
      );
      console.error('Enroll failed:', err);
    }
  };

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

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => (
            <GlassCard
              key={s.id}
              hover
              onClick={() => navigate(`/course/${s.id}`)}
              className="group cursor-pointer flex flex-col"
            >
              {/* Thumbnail */}
              <div className="relative -mx-6 -mt-6 mb-4 overflow-hidden rounded-t-xl">
                {s.thumbnail ? (
                  <img
                    src={s.thumbnail}
                    alt={s.title}
                    className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                      (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                    }}
                  />
                ) : null}
                <div className={`h-44 w-full gradient-primary flex items-center justify-center ${s.thumbnail ? 'hidden' : ''}`}>
                  <BookOpen className="h-12 w-12 text-white/60" />
                </div>
              </div>

              {/* Title */}
              <h2 className="font-semibold text-lg text-foreground group-hover:gradient-text transition-all line-clamp-1">{s.title}</h2>

              {/* Instructor */}
              <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <User className="h-3.5 w-3.5" />
                <span>{s.instructorName || 'Unknown Instructor'}</span>
              </div>

              {/* Description */}
              <p className="mt-2 text-sm text-muted-foreground line-clamp-2 flex-1">{s.description}</p>

              {/* Stats row */}
              <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <PlayCircle className="h-3.5 w-3.5" />
                  {s.totalLessons ?? s.videoCount ?? 0} lessons
                </span>
                {s.duration && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {s.duration}
                  </span>
                )}
              </div>

              {/* Progress bar */}
              {s.enrolled && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Progress</span>
                    <span className="text-primary font-medium">{s.progress ?? 0}%</span>
                  </div>
                  <GradientProgress value={s.progress ?? 0} />
                </div>
              )}

              {/* Dynamic button */}
              <div className="mt-4">
                {s.enrolled ? (
                  <GradientButton
                    size="sm"
                    variant="primary"
                    className="w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/course/${s.id}`);
                    }}
                  >
                    Continue Learning
                  </GradientButton>
                ) : (
                  <GradientButton
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={(e) => enrollCourse(s.id, e)}
                  >
                    Enroll Now
                  </GradientButton>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

