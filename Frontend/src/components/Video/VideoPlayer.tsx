import { useEffect, useRef, useCallback, useState } from 'react';
import YouTube, { YouTubeEvent } from 'react-youtube';
import { AlertTriangle } from 'lucide-react';

interface VideoPlayerProps {
  videoId: string;
  youtubeUrl: string;
  startPositionSeconds: number;
  onProgress: (currentTime: number) => void;
  onCompleted: () => void;
}

function extractYouTubeId(url: string): string {
  const match = url.match(/(?:embed\/|v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match?.[1] || url;
}

export function VideoPlayer({ videoId, youtubeUrl, startPositionSeconds, onProgress, onCompleted }: VideoPlayerProps) {
  const playerRef = useRef<any>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const completedRef = useRef(false);
  const [videoError, setVideoError] = useState(false);

  const ytId = extractYouTubeId(youtubeUrl);

  const startTracking = useCallback(() => {
    if (intervalRef.current) return;
    intervalRef.current = setInterval(() => {
      if (playerRef.current) {
        const time = playerRef.current.getCurrentTime();
        if (time) onProgress(time);
      }
    }, 5000);
  }, [onProgress]);

  const stopTracking = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    completedRef.current = false;
    setVideoError(false);
    return () => {
      stopTracking();
      if (playerRef.current) {
        const time = playerRef.current.getCurrentTime();
        if (time) onProgress(time);
      }
    };
  }, [videoId, stopTracking, onProgress]);

  const onReady = (e: YouTubeEvent) => {
    playerRef.current = e.target;
    if (startPositionSeconds > 0) {
      e.target.seekTo(startPositionSeconds, true);
    }
  };

  const onStateChange = (e: YouTubeEvent) => {
    const state = e.data;
    if (state === 1) startTracking();
    if (state === 2) {
      stopTracking();
      const time = playerRef.current?.getCurrentTime();
      if (time) onProgress(time);
    }
    if (state === 0 && !completedRef.current) {
      completedRef.current = true;
      stopTracking();
      onCompleted();
    }
  };

  const onError = (e: YouTubeEvent) => {
    // YouTube error codes: 2 (invalid param), 100 (not found), 101/150 (restricted)
    console.warn(`[VideoPlayer] YouTube error code: ${e.data} for video: ${ytId}`);
    setVideoError(true);
    stopTracking();
  };

  if (videoError) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl glass border border-white/[0.08] flex flex-col items-center justify-center gap-3 bg-destructive/5">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10">
          <AlertTriangle className="h-7 w-7 text-destructive" />
        </div>
        <p className="text-lg font-medium text-foreground">Video Unavailable</p>
        <p className="text-sm text-muted-foreground max-w-sm text-center">
          This video is no longer available on YouTube. It may have been removed or made private.
        </p>
      </div>
    );
  }

  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl glass border border-white/[0.08]">
      <YouTube
        videoId={ytId}
        opts={{
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 0,
            rel: 0,
            modestbranding: 1,
          },
        }}
        onReady={onReady}
        onStateChange={onStateChange}
        onError={onError}
        className="h-full w-full [&>iframe]:h-full [&>iframe]:w-full"
      />
    </div>
  );
}
