import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { VideoPlayer } from '@/components/Video/VideoPlayer';
import { useVideoStore } from '@/stores/videoStore';
import { useSidebarStore } from '@/stores/sidebarStore';
import { Spinner } from '@/components/Common/Spinner';
import { Alert } from '@/components/Common/Alert';
import { GradientButton } from '@/components/UI/GradientButton';
import { ChevronLeft, ChevronRight, Lock, PartyPopper, CheckCircle2 } from 'lucide-react';
import apiClient from '@/lib/apiClient';

interface VideoData {
  id: string;
  title: string;
  description?: string;
  youtube_url: string;
  is_locked: boolean;
  next_video_id: string | null;
  previous_video_id: string | null;
}

interface ProgressData {
  last_position_seconds: number;
  is_completed: boolean;
}

export default function VideoPage() {
  const { subjectId, videoId } = useParams<{ subjectId: string; videoId: string }>();
  const navigate = useNavigate();
  const { setVideo, isCompleted } = useVideoStore();
  const { markVideoCompleted } = useSidebarStore();

  const [video, setVideoData] = useState<VideoData | null>(null);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showComplete, setShowComplete] = useState(false);

  useEffect(() => {
    if (!videoId) return;
    setLoading(true);
    setError(null);
    setShowComplete(false);

    Promise.all([
      apiClient.get(`/videos/${videoId}`),
      apiClient.get(`/progress/videos/${videoId}`).catch(() => ({ data: { last_position_seconds: 0, is_completed: false } })),
    ])
      .then(([videoRes, progressRes]) => {
        setVideoData(videoRes.data);
        setProgress(progressRes.data);
        setVideo({
          currentVideoId: videoRes.data.id,
          subjectId,
          nextVideoId: videoRes.data.next_video_id,
          prevVideoId: videoRes.data.previous_video_id,
          isCompleted: progressRes.data.is_completed,
        });
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load video'))
      .finally(() => setLoading(false));
  }, [videoId, subjectId, setVideo]);

  const handleProgress = useCallback((currentTime: number) => {
    if (!videoId) return;
    apiClient.post(`/progress/videos/${videoId}`, {
      last_position_seconds: Math.floor(currentTime),
      is_completed: false,
    }).catch(() => {});
  }, [videoId]);

  const handleCompleted = useCallback(() => {
    if (!videoId) return;
    apiClient.post(`/progress/videos/${videoId}`, {
      last_position_seconds: 0,
      is_completed: true,
    }).catch(() => {});
    markVideoCompleted(videoId);
    setVideo({ isCompleted: true });

    if (video?.next_video_id) {
      setTimeout(() => {
        navigate(`/subjects/${subjectId}/video/${video.next_video_id}`);
      }, 1500);
    } else {
      setShowComplete(true);
    }
  }, [videoId, video, subjectId, navigate, markVideoCompleted, setVideo]);

  const handleMarkComplete = useCallback(() => {
    if (!videoId) return;
    apiClient.post(`/progress/videos/${videoId}`, {
      last_position_seconds: 0,
      is_completed: true,
    }).catch(() => {});
    markVideoCompleted(videoId);
    setVideo({ isCompleted: true });
  }, [videoId, markVideoCompleted, setVideo]);

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  if (error) {
    return <div className="p-6"><Alert message={error} /></div>;
  }

  if (!video) return null;

  if (video.is_locked) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-muted-foreground">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl glass">
          <Lock className="h-7 w-7" />
        </div>
        <p className="text-lg font-medium text-foreground">Complete previous video to unlock</p>
        {video.previous_video_id && (
          <GradientButton
            variant="outline"
            onClick={() => navigate(`/subjects/${subjectId}/video/${video.previous_video_id}`)}
          >
            Go to previous video
          </GradientButton>
        )}
      </div>
    );
  }

  if (showComplete) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl gradient-primary glow-primary animate-pulse-glow">
          <PartyPopper className="h-10 w-10 text-primary-foreground" />
        </div>
        <h2 className="text-2xl font-bold gradient-text">Course Completed! 🎉</h2>
        <p className="text-muted-foreground">Congratulations on finishing all videos</p>
        <GradientButton onClick={() => navigate('/')}>
          Back to courses
        </GradientButton>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl p-6">
      <VideoPlayer
        videoId={video.id}
        youtubeUrl={video.youtube_url}
        startPositionSeconds={progress?.last_position_seconds || 0}
        onProgress={handleProgress}
        onCompleted={handleCompleted}
      />

      <div className="mt-5">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-xl font-bold text-foreground">{video.title}</h1>
          {isCompleted && (
            <div className="flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-xs font-medium text-success shrink-0">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Completed
            </div>
          )}
        </div>
        {video.description && (
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{video.description}</p>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-5">
        <GradientButton
          variant="outline"
          size="sm"
          disabled={!video.previous_video_id}
          onClick={() => video.previous_video_id && navigate(`/subjects/${subjectId}/video/${video.previous_video_id}`)}
        >
          <ChevronLeft className="mr-1 h-4 w-4" /> Previous
        </GradientButton>

        {isCompleted ? (
          <div className="flex items-center gap-1.5 rounded-full bg-success/15 px-5 py-2 text-sm font-medium text-success">
            <CheckCircle2 className="h-4 w-4" />
            Completed
          </div>
        ) : (
          <GradientButton
            size="sm"
            onClick={handleMarkComplete}
            className="bg-emerald-600 hover:bg-emerald-500 border-emerald-500/30"
          >
            <CheckCircle2 className="mr-1.5 h-4 w-4" /> Mark Complete
          </GradientButton>
        )}

        <GradientButton
          variant="outline"
          size="sm"
          disabled={!video.next_video_id}
          onClick={() => video.next_video_id && navigate(`/subjects/${subjectId}/video/${video.next_video_id}`)}
        >
          Next <ChevronRight className="ml-1 h-4 w-4" />
        </GradientButton>
      </div>
    </div>
  );
}
