import { SubjectTree } from '@/stores/sidebarStore';
import { SectionItem } from './SectionItem';
import { GradientProgress } from '@/components/UI/GradientProgress';

interface SubjectSidebarProps {
  tree: SubjectTree | null;
  subjectId: string;
  progress: { completed: number; total: number; percentage: number } | null;
  onVideoClick: (videoId: string) => void;
}

export function SubjectSidebar({ tree, subjectId, progress, onVideoClick }: SubjectSidebarProps) {
  if (!tree) return null;

  return (
    <aside className="hidden w-72 shrink-0 border-r border-white/[0.06] bg-sidebar lg:block overflow-y-auto">
      <div className="p-4 border-b border-white/[0.06]">
        <h2 className="text-sm font-semibold text-foreground truncate">{tree.title}</h2>
        {progress && (
          <div className="mt-3">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>{progress.completed}/{progress.total} lessons</span>
              <span>{progress.percentage}%</span>
            </div>
            <GradientProgress value={progress.percentage} />
          </div>
        )}
      </div>

      <nav className="py-2">
        {tree.sections.map((section) => (
          <SectionItem key={section.id} section={section} onVideoClick={onVideoClick} />
        ))}
      </nav>
    </aside>
  );
}
