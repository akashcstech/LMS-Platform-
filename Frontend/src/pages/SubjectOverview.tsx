import { useSidebarStore } from '@/stores/sidebarStore';
import { GlassCard } from '@/components/UI/GlassCard';
import { GradientProgress } from '@/components/UI/GradientProgress';
import { BookOpen, Check, Lock } from 'lucide-react';

export default function SubjectOverview() {
  const tree = useSidebarStore((s) => s.tree);

  if (!tree) return null;

  const totalVideos = tree.sections.reduce((acc, s) => acc + s.videos.length, 0);
  const completedVideos = tree.sections.reduce((acc, s) => acc + s.videos.filter((v) => v.is_completed).length, 0);
  const pct = totalVideos ? Math.round((completedVideos / totalVideos) * 100) : 0;

  return (
    <div className="container max-w-2xl py-8">
      <h1 className="text-2xl font-bold gradient-text">{tree.title}</h1>
      <p className="mt-2 text-muted-foreground">{tree.description}</p>

      <GlassCard className="mt-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-semibold text-foreground">{completedVideos} / {totalVideos} videos</span>
        </div>
        <GradientProgress value={pct} size="md" />
        <p className="mt-2 text-xs text-muted-foreground">{pct}% complete</p>
      </GlassCard>

      <div className="mt-8 space-y-5">
        {tree.sections.map((section) => (
          <div key={section.id}>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">{section.title}</h3>
            <div className="space-y-1">
              {section.videos.map((v) => (
                <div key={v.id} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-white/[0.04] transition-colors">
                  {v.is_completed ? (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/20">
                      <Check className="h-3 w-3 text-success" />
                    </div>
                  ) : v.is_locked ? (
                    <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
                  ) : (
                    <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <span className={v.is_locked ? 'text-muted-foreground' : ''}>{v.title}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
