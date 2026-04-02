import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/Layout/AppShell';
import { Spinner } from '@/components/Common/Spinner';
import { Alert } from '@/components/Common/Alert';
import { GlassCard } from '@/components/UI/GlassCard';
import { GradientButton } from '@/components/UI/GradientButton';
import { GradientProgress } from '@/components/UI/GradientProgress';
import apiClient from '@/lib/apiClient';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Layers,
  Lock,
  PlayCircle,
  User,
} from 'lucide-react';

interface Video {
  id: string;
  title: string;
  order_index: number;
  duration_seconds: number;
  is_completed: boolean;
  locked: boolean;
}

interface Section {
  id: string;
  title: string;
  order_index: number;
  videos: Video[];
}

interface CourseDetail {
  id: string;
  title: string;
  description: string;
  instructorName: string;
  thumbnail: string | null;
  whatYouWillLearn: string[];
  totalLessons: number;
  totalDuration: string;
  sectionCount: number;
  enrolled: boolean;
  sections: Section[];
}

function formatVideoTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    apiClient
      .get(`/subjects/${id}/tree`)
      .then(({ data }) => {
        setCourse(data);
        // Auto-expand first section
        if (data.sections?.length > 0) {
          setExpandedSections(new Set([data.sections[0].id]));
        }
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load course'))
      .finally(() => setLoading(false));
  }, [id]);

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  const handleLessonClick = (video: Video) => {
    if (!course?.enrolled || video.locked) return;
    navigate(`/subjects/${id}/video/${video.id}`);
  };

  const [enrolling, setEnrolling] = useState(false);

  const handleEnroll = async () => {
    if (!course) return;

    if (course.enrolled) {
      // Already enrolled — just navigate to first video
      if (course.sections.length > 0) {
        const firstVideo = course.sections[0]?.videos?.[0];
        if (firstVideo) {
          navigate(`/subjects/${id}/video/${firstVideo.id}`);
        } else {
          navigate(`/subjects/${id}`);
        }
      }
      return;
    }

    // Optimistic UI update
    setCourse((prev) => (prev ? { ...prev, enrolled: true } : prev));
    setEnrolling(true);

    try {
      await apiClient.post(`/courses/${id}/enroll`);

      // Navigate to first video after successful enrollment
      if (course.sections.length > 0) {
        const firstVideo = course.sections[0]?.videos?.[0];
        if (firstVideo) {
          navigate(`/subjects/${id}/video/${firstVideo.id}`);
        } else {
          navigate(`/subjects/${id}`);
        }
      }
    } catch (err) {
      // Rollback on failure
      setCourse((prev) => (prev ? { ...prev, enrolled: false } : prev));
      console.error('Enroll failed:', err);
    } finally {
      setEnrolling(false);
    }
  };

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
        <div className="container py-8">
          <Alert message={error} />
        </div>
      </AppShell>
    );
  }

  if (!course) return null;

  const totalCompleted = course.sections.reduce(
    (acc, s) => acc + s.videos.filter((v) => v.is_completed).length,
    0
  );
  const progressPct = course.totalLessons > 0 ? Math.round((totalCompleted / course.totalLessons) * 100) : 0;

  return (
    <AppShell>
      <div className="min-h-screen">
        {/* Hero Banner */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0">
            {course.thumbnail ? (
              <img
                src={course.thumbnail}
                alt={course.title}
                className="h-full w-full object-cover opacity-20 blur-sm"
              />
            ) : (
              <div className="h-full w-full gradient-primary opacity-30" />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/80 to-background" />
          </div>

          <div className="container relative py-12 md:py-16">
            <div className="grid gap-8 md:grid-cols-5">
              {/* Course Info */}
              <div className="md:col-span-3 flex flex-col justify-center">
                <h1 className="text-3xl md:text-4xl font-bold gradient-text leading-tight">
                  {course.title}
                </h1>
                <p className="mt-4 text-muted-foreground leading-relaxed max-w-2xl">
                  {course.description}
                </p>

                <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                  <User className="h-4 w-4" />
                  <span>{course.instructorName}</span>
                </div>

                {/* Stats */}
                <div className="mt-5 flex flex-wrap gap-5 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <PlayCircle className="h-4 w-4 text-primary" />
                    {course.totalLessons} lessons
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-primary" />
                    {course.totalDuration}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-primary" />
                    {course.sectionCount} sections
                  </span>
                </div>

                {/* Progress (if enrolled) */}
                {course.enrolled && (
                  <div className="mt-5 max-w-sm">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                      <span>{totalCompleted} / {course.totalLessons} completed</span>
                      <span className="text-primary font-medium">{progressPct}%</span>
                    </div>
                    <GradientProgress value={progressPct} size="md" />
                  </div>
                )}

                {/* Action button */}
                <div className="mt-6">
                  <GradientButton size="lg" onClick={handleEnroll}>
                    {course.enrolled ? 'Continue Learning' : 'Enroll Now'}
                  </GradientButton>
                </div>
              </div>

              {/* Thumbnail card */}
              <div className="md:col-span-2 flex items-center justify-center">
                <div className="w-full overflow-hidden rounded-xl border border-white/[0.1] shadow-2xl shadow-primary/10">
                  {course.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="h-52 md:h-64 w-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="h-52 md:h-64 w-full gradient-primary flex items-center justify-center">
                      <BookOpen className="h-16 w-16 text-white/50" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content sections */}
        <div className="container pb-16">
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Left column */}
            <div className="lg:col-span-2 space-y-8">
              {/* What You Will Learn */}
              {course.whatYouWillLearn && course.whatYouWillLearn.length > 0 && (
                <GlassCard>
                  <h2 className="text-xl font-bold text-foreground mb-4">What You Will Learn</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {course.whatYouWillLearn.map((item, i) => (
                      <div key={i} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 mt-0.5 text-success shrink-0" />
                        <span className="text-sm text-muted-foreground">{item}</span>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              )}

              {/* Curriculum */}
              <div>
                <h2 className="text-xl font-bold text-foreground mb-4">Course Curriculum</h2>
                {course.sections.length === 0 ? (
                  <GlassCard>
                    <div className="text-center py-8 text-muted-foreground">
                      <BookOpen className="mx-auto h-10 w-10 mb-3 opacity-50" />
                      <p>No lessons available</p>
                    </div>
                  </GlassCard>
                ) : (
                  <div className="space-y-2">
                    {course.sections.map((section) => {
                      const isExpanded = expandedSections.has(section.id);
                      const sectionCompleted = section.videos.filter((v) => v.is_completed).length;
                      const sectionTotal = section.videos.length;
                      const sectionDuration = section.videos.reduce((a, v) => a + v.duration_seconds, 0);

                      return (
                        <GlassCard key={section.id} className="!p-0 overflow-hidden">
                          {/* Section header */}
                          <button
                            className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.04]"
                            onClick={() => toggleSection(section.id)}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4 text-primary shrink-0" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                              )}
                              <span className="font-medium text-foreground truncate">{section.title}</span>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
                              <span>{sectionCompleted}/{sectionTotal} lessons</span>
                              <span className="text-muted-foreground/50">•</span>
                              <span>{formatVideoTime(sectionDuration)}</span>
                            </div>
                          </button>

                          {/* Video list */}
                          {isExpanded && (
                            <div className="border-t border-white/[0.06]">
                              {section.videos.map((video) => {
                                const isClickable = course.enrolled && !video.locked;
                                return (
                                  <div
                                    key={video.id}
                                    onClick={() => handleLessonClick(video)}
                                    className={`flex items-center gap-3 px-5 py-3 text-sm transition-colors border-b border-white/[0.04] last:border-b-0 ${
                                      isClickable
                                        ? 'cursor-pointer hover:bg-white/[0.04]'
                                        : 'opacity-60'
                                    }`}
                                  >
                                    {/* Icon */}
                                    <div className="shrink-0">
                                      {video.is_completed ? (
                                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-success/20">
                                          <CheckCircle2 className="h-3 w-3 text-success" />
                                        </div>
                                      ) : video.locked || !course.enrolled ? (
                                        <Lock className="h-4 w-4 text-muted-foreground" />
                                      ) : (
                                        <PlayCircle className="h-4 w-4 text-primary" />
                                      )}
                                    </div>

                                    {/* Title */}
                                    <span className={`flex-1 ${video.locked && !course.enrolled ? 'text-muted-foreground' : 'text-foreground'}`}>
                                      {video.title}
                                    </span>

                                    {/* Duration */}
                                    <span className="text-xs text-muted-foreground shrink-0">
                                      {formatVideoTime(video.duration_seconds)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </GlassCard>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right column - Course Stats card (sticky) */}
            <div className="lg:col-span-1">
              <div className="sticky top-24">
                <GlassCard>
                  <h3 className="font-semibold text-foreground mb-4">Course Details</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Instructor
                      </span>
                      <span className="text-foreground font-medium">{course.instructorName}</span>
                    </div>
                    <div className="h-px bg-white/[0.06]" />
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <PlayCircle className="h-4 w-4" />
                        Lessons
                      </span>
                      <span className="text-foreground font-medium">{course.totalLessons}</span>
                    </div>
                    <div className="h-px bg-white/[0.06]" />
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Duration
                      </span>
                      <span className="text-foreground font-medium">{course.totalDuration}</span>
                    </div>
                    <div className="h-px bg-white/[0.06]" />
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground flex items-center gap-2">
                        <Layers className="h-4 w-4" />
                        Sections
                      </span>
                      <span className="text-foreground font-medium">{course.sectionCount}</span>
                    </div>
                  </div>

                  {course.enrolled && (
                    <div className="mt-5 pt-4 border-t border-white/[0.06]">
                      <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                        <span>Your progress</span>
                        <span className="text-primary font-medium">{progressPct}%</span>
                      </div>
                      <GradientProgress value={progressPct} size="md" />
                    </div>
                  )}

                  <div className="mt-5">
                    <GradientButton className="w-full" onClick={handleEnroll}>
                      {course.enrolled ? 'Continue Learning' : 'Enroll Now'}
                    </GradientButton>
                  </div>
                </GlassCard>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
