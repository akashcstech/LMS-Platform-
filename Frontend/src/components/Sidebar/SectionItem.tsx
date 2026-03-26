import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Section } from '@/stores/sidebarStore';
import { ChevronDown, ChevronRight, Check, Lock, Play } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface SectionItemProps {
  section: Section;
  onVideoClick: (videoId: string) => void;
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function SectionItem({ section, onVideoClick }: SectionItemProps) {
  const [open, setOpen] = useState(true);
  const { videoId } = useParams();

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-1.5 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
      >
        {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        {section.title}
      </button>

      {open && (
        <ul className="space-y-0.5 px-2 pb-1">
          {section.videos.map((v) => {
            const active = v.id === videoId;
            const locked = v.is_locked;
            const duration = formatDuration(v.duration_seconds);

            const content = (
              <li key={v.id}>
                <button
                  disabled={locked}
                  onClick={() => !locked && onVideoClick(v.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all duration-200
                    ${active
                      ? 'bg-primary/15 text-primary border border-primary/20 glow-sm font-medium'
                      : locked
                        ? 'cursor-not-allowed opacity-40 text-sidebar-foreground'
                        : 'hover:bg-white/[0.06] text-sidebar-foreground hover:text-foreground'
                    }
                  `}
                >
                  {v.is_completed ? (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-success/20">
                      <Check className="h-3 w-3 text-success" />
                    </div>
                  ) : locked ? (
                    <Lock className="h-4 w-4 shrink-0" />
                  ) : active ? (
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full gradient-primary">
                      <Play className="h-2.5 w-2.5 text-primary-foreground ml-0.5" />
                    </div>
                  ) : (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/[0.15]">
                      <span className="h-1.5 w-1.5 rounded-full bg-white/[0.3]" />
                    </span>
                  )}
                  <span className="truncate text-left flex-1">{v.title}</span>
                  {duration && (
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground/70 tabular-nums">{duration}</span>
                  )}
                </button>
              </li>
            );

            if (locked) {
              return (
                <Tooltip key={v.id}>
                  <TooltipTrigger asChild>{content}</TooltipTrigger>
                  <TooltipContent side="right" className="glass text-xs">Complete previous video</TooltipContent>
                </Tooltip>
              );
            }

            return content;
          })}
        </ul>
      )}
    </div>
  );
}
