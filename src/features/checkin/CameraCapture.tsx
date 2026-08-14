import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/shared/i18n";
import { IconCameraFlip, IconCross, IconImage } from "@/shared/icons";
import { hapticImpact } from "@/shared/lib/haptics";
import { showBackButton } from "@/shared/lib/telegram";
import { Button, Spinner } from "@/shared/ui";
import styles from "./CameraCapture.module.css";

export type CameraCaptureProps = {
  onCapture: (file: File) => void;
  onPickGallery: () => void;
  onClose: () => void;
  busy?: boolean;
};

type CameraDevice = {
  id: string;
  key: string;
  label: string;
};

type PhotoRange = { max?: number };

type PhotoCapabilities = {
  imageWidth?: PhotoRange;
  imageHeight?: PhotoRange;
};

type PhotoSettings = {
  imageWidth?: number;
  imageHeight?: number;
};

type ImageCaptureLike = {
  getPhotoCapabilities?: () => Promise<PhotoCapabilities>;
  takePhoto: (settings?: PhotoSettings) => Promise<Blob>;
};

type ImageCaptureConstructor = new (track: MediaStreamTrack) => ImageCaptureLike;

const LENS_KEY = "bg.camera.lens.v2";

/* Ask the WebView for its largest practical video stream. ImageCapture below can still use
   the camera's native still path when the WebView exposes it. */
const HIGH_QUALITY_VIDEO: MediaTrackConstraints = {
  width: { ideal: 4096 },
  height: { ideal: 3072 },
  frameRate: { ideal: 30, max: 30 },
};

function normalizeLabel(label: string): string {
  return label.trim().toLowerCase().replace(/\s+/g, " ");
}

/* Android often changes deviceId between WebView launches. Camera2 numbers and labels are
   stable enough to remember the selected physical lens without remembering the id itself. */
function deviceKey(label: string, id: string): string {
  const normalized = normalizeLabel(label);
  const camera2 = normalized.match(/\bcamera2\s*(\d+)\b/);
  if (camera2?.[1]) {
    return `camera2:${camera2[1]}`;
  }
  return normalized ? `label:${normalized}` : `session:${id}`;
}

function lensScore(device: CameraDevice): number {
  const label = device.label.toLowerCase();
  const camera2 = label.match(/\bcamera2\s*(\d+)\b/);
  let score = 0;

  if (camera2?.[1] && Number(camera2[1]) === 0) {
    score += 1000;
  }
  if (/\b(main|primary|standard)\b/.test(label)) {
    score += 100;
  }
  if (/\bwide\b/.test(label) && !/ultra.?wide/.test(label)) {
    score += 20;
  }
  if (/tele|macro|ultra.?wide|depth/.test(label)) {
    score -= 100;
  }
  return score;
}

async function backCameraDevices(): Promise<CameraDevice[]> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter(
        (device) => device.kind === "videoinput" && /back|rear|environment/i.test(device.label),
      )
      .map((device) => ({
        id: device.deviceId,
        key: deviceKey(device.label, device.deviceId),
        label: device.label,
      }))
      .sort((a, b) => lensScore(b) - lensScore(a) || a.key.localeCompare(b.key));
  } catch {
    return [];
  }
}

function storedLensKey(): string | null {
  try {
    const raw = localStorage.getItem(LENS_KEY);
    /* Ignore the numeric index written by the old implementation. It was not stable. */
    return raw && !/^\d+$/.test(raw) ? raw : null;
  } catch {
    return null;
  }
}

function rememberLens(device: CameraDevice): void {
  try {
    localStorage.setItem(LENS_KEY, device.key);
  } catch {
    /* The choice just does not survive the session. */
  }
}

function preferredBackDevice(
  devices: CameraDevice[],
  selectedKey: string | null,
): CameraDevice | undefined {
  return devices.find((device) => device.key === selectedKey) ?? devices[0];
}

function cameraConstraints(
  facing: "user" | "environment",
  deviceId?: string,
): MediaStreamConstraints {
  const video: MediaTrackConstraints = { ...HIGH_QUALITY_VIDEO };
  if (deviceId) {
    video.deviceId = { exact: deviceId };
  } else {
    video.facingMode = { ideal: facing };
  }
  return { video, audio: false };
}

async function requestCamera(
  facing: "user" | "environment",
  deviceId?: string,
  fallbackToFacing = true,
): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia(cameraConstraints(facing, deviceId));
  } catch (error) {
    if (!deviceId || !fallbackToFacing) {
      throw error;
    }
    return navigator.mediaDevices.getUserMedia(cameraConstraints(facing));
  }
}

function stopStream(stream: MediaStream | null | undefined): void {
  for (const track of stream?.getTracks() ?? []) {
    track.stop();
  }
}

async function tuneTrack(track: MediaStreamTrack | undefined): Promise<void> {
  if (!track || typeof track.applyConstraints !== "function") {
    return;
  }
  try {
    await track.applyConstraints(HIGH_QUALITY_VIDEO);
  } catch {
    /* Some Android WebViews reject a capability they cannot expose. Keep the stream alive. */
  }
}

async function switchTrackDevice(track: MediaStreamTrack, deviceId: string): Promise<boolean> {
  if (typeof track.applyConstraints !== "function") {
    return false;
  }
  try {
    await track.applyConstraints({ deviceId: { exact: deviceId } });
  } catch {
    return false;
  }

  const actualId = track.getSettings?.().deviceId;
  if (actualId && actualId !== deviceId) {
    return false;
  }
  await tuneTrack(track);
  return true;
}

function imageCaptureConstructor(): ImageCaptureConstructor | undefined {
  return (globalThis as typeof globalThis & { ImageCapture?: ImageCaptureConstructor })
    .ImageCapture;
}

function photoSettings(capabilities: PhotoCapabilities): PhotoSettings | undefined {
  const width = capabilities.imageWidth?.max;
  const height = capabilities.imageHeight?.max;
  const settings: PhotoSettings = {};
  if (typeof width === "number" && Number.isFinite(width) && width > 0) {
    settings.imageWidth = Math.round(width);
  }
  if (typeof height === "number" && Number.isFinite(height) && height > 0) {
    settings.imageHeight = Math.round(height);
  }
  return Object.keys(settings).length > 0 ? settings : undefined;
}

/* ImageCapture asks the camera HAL for a still photo instead of saving one video frame. */
async function captureNativeStill(track: MediaStreamTrack): Promise<Blob | null> {
  const Constructor = imageCaptureConstructor();
  if (!Constructor) {
    return null;
  }

  try {
    const capture = new Constructor(track);
    let settings: PhotoSettings | undefined;
    if (capture.getPhotoCapabilities) {
      try {
        settings = photoSettings(await capture.getPhotoCapabilities());
      } catch {
        /* takePhoto without optional settings is the safer WebView path. */
      }
    }
    try {
      return settings ? await capture.takePhoto(settings) : await capture.takePhoto();
    } catch {
      return capture.takePhoto();
    }
  } catch {
    return null;
  }
}

async function captureVideoFrame(
  video: HTMLVideoElement,
  track: MediaStreamTrack | undefined,
): Promise<Blob | null> {
  const settings = track?.getSettings();
  const width = video.videoWidth || settings?.width || 0;
  const height = video.videoHeight || settings?.height || 0;
  if (!width || !height) {
    return null;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(video, 0, 0, width, height);

  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", 0.98);
  });
}

/* Telegram's Android WebView ignores <input capture> and always opens the gallery. */
export function CameraCapture({ onCapture, onPickGallery, onClose, busy }: CameraCaptureProps) {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const initialLensKey = storedLensKey();
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [backDevices, setBackDevices] = useState<CameraDevice[]>([]);
  const [lens, setLens] = useState(0);
  const lensRef = useRef(0);
  const backDevicesRef = useRef<CameraDevice[]>([]);
  const lensKeyRef = useRef<string | null>(initialLensKey);
  const [lensHint, setLensHint] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shooting, setShooting] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => showBackButton(onClose), [onClose]);

  const stop = useCallback(() => {
    stopStream(streamRef.current);
    streamRef.current = null;
  }, []);

  const attach = useCallback(async (stream: MediaStream) => {
    const previous = streamRef.current;
    streamRef.current = stream;
    await tuneTrack(stream.getVideoTracks()[0]);
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      await videoRef.current.play().catch(() => undefined);
    }
    stopStream(previous);
    setReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function start() {
      setReady(false);
      setFailed(false);
      try {
        const initialDevices = facing === "environment" ? await backCameraDevices() : [];
        const preferred = preferredBackDevice(initialDevices, lensKeyRef.current);
        const stream = await requestCamera(facing, preferred?.id);
        if (cancelled) {
          stopStream(stream);
          return;
        }

        await attach(stream);
        if (cancelled) {
          stopStream(stream);
          return;
        }

        if (facing === "environment") {
          let devices = await backCameraDevices();
          if (devices.length === 0) {
            devices = initialDevices;
          }

          const target = preferredBackDevice(devices, lensKeyRef.current);
          const track = stream.getVideoTracks()[0];
          let activeId = track?.getSettings().deviceId;
          if (target && target.id !== activeId && track) {
            if (await switchTrackDevice(track, target.id)) {
              activeId = target.id;
            }
          }

          if (cancelled) {
            return;
          }

          backDevicesRef.current = devices;
          setBackDevices(devices);
          const activeIndex = Math.max(
            0,
            devices.findIndex((device) => device.id === activeId),
          );
          lensRef.current = activeIndex;
          setLens(activeIndex);
          const active = devices[activeIndex] ?? target;
          if (active) {
            lensKeyRef.current = active.key;
            rememberLens(active);
          }
        } else {
          backDevicesRef.current = [];
          setBackDevices([]);
        }
      } catch {
        if (!cancelled) {
          stop();
          setReady(false);
          setFailed(true);
        }
      }
    }

    void start();
    return () => {
      cancelled = true;
    };
  }, [attach, facing, stop]);

  useEffect(() => stop, [stop]);

  const mirrored = facing === "user";
  const lensCount = facing === "environment" ? backDevices.length : 0;

  /* the hint says the lens may be the wrong one; it has done its job after a few seconds */
  useEffect(() => {
    if (lensCount < 2) {
      return;
    }
    setLensHint(true);
    const timer = setTimeout(() => setLensHint(false), 5000);
    return () => clearTimeout(timer);
  }, [lensCount]);

  const flip = () => {
    if (switching || shooting || busy) {
      return;
    }
    setFacing((current) => (current === "user" ? "environment" : "user"));
  };

  const nextLens = async () => {
    const devices = backDevicesRef.current;
    if (devices.length < 2 || switching || shooting || busy) {
      return;
    }

    const next = (lensRef.current + 1) % devices.length;
    const target = devices[next];
    if (!target) {
      return;
    }

    setSwitching(true);
    setLensHint(false);
    try {
      const track = streamRef.current?.getVideoTracks()[0];
      let switched = track ? await switchTrackDevice(track, target.id) : false;

      if (!switched) {
        /* Keep the old stream alive until the replacement exists. This avoids Telegram
           treating a stop-then-start pair as a fresh permission request. */
        const replacement = await requestCamera("environment", target.id, false);
        const replacementId = replacement.getVideoTracks()[0]?.getSettings().deviceId;
        if (replacementId && replacementId !== target.id) {
          stopStream(replacement);
          throw new Error("selected lens was not opened");
        }
        await attach(replacement);
        switched = true;
      }

      if (switched) {
        lensRef.current = next;
        setLens(next);
        lensKeyRef.current = target.key;
        rememberLens(target);
      }
    } catch {
      /* Keep the currently working lens if Android rejects the requested one. */
    } finally {
      setSwitching(false);
    }
  };

  const shoot = async () => {
    const video = videoRef.current;
    const track = streamRef.current?.getVideoTracks()[0];
    if (!video || !track || !ready || shooting || busy) {
      return;
    }
    setShooting(true);
    hapticImpact("medium");

    let blob: Blob | null = null;
    try {
      blob = await captureNativeStill(track);
      if (!blob) {
        blob = await captureVideoFrame(video, track);
      }
    } finally {
      setShooting(false);
    }
    if (!blob) {
      return;
    }

    stop();
    onCapture(new File([blob], "checkin.jpg", { type: blob.type || "image/jpeg" }));
  };

  const working = shooting || busy || switching;

  return createPortal(
    <motion.div
      className={styles.screen}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <video
        ref={videoRef}
        className={styles.video}
        data-mirrored={mirrored || undefined}
        playsInline
        muted
        autoPlay
      />

      {!ready && !failed && !working && (
        <div className={styles.state}>
          <Spinner />
        </div>
      )}

      {working && (
        <div className={styles.state}>
          <Spinner />
          <span className={styles.stateText}>{t.camera.processing}</span>
        </div>
      )}

      {failed && (
        <div className={styles.state}>
          <p className={styles.failedText}>{t.camera.denied}</p>
          <Button variant="secondary" icon={<IconImage size={16} />} onClick={onPickGallery}>
            {t.checkinSheet.fromGallery}
          </Button>
        </div>
      )}

      <header className={styles.header}>
        <button
          type="button"
          className={styles.round}
          onClick={onClose}
          aria-label={t.common.close}
        >
          <IconCross size={16} />
        </button>
      </header>

      {lensCount > 1 && !working && (
        <div className={styles.lensBox}>
          <AnimatePresence>
            {lensHint && (
              <motion.span
                className={styles.lensHint}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.2 }}
              >
                {t.camera.lensHint}
              </motion.span>
            )}
          </AnimatePresence>
          <button
            type="button"
            className={styles.lens}
            onClick={() => void nextLens()}
            aria-label={t.camera.lens}
          >
            {t.camera.lensLabel((lens ?? 0) + 1, lensCount)}
          </button>
        </div>
      )}

      {!failed && (
        <footer className={styles.footer}>
          <button
            type="button"
            className={styles.side}
            onClick={onPickGallery}
            aria-label={t.checkinSheet.fromGallery}
          >
            <IconImage size={20} />
          </button>

          <button
            type="button"
            className={styles.shutter}
            onClick={() => void shoot()}
            disabled={!ready || working}
            aria-label={t.camera.shoot}
          >
            <span className={styles.shutterRing} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={styles.side}
            onClick={flip}
            disabled={working}
            aria-label={t.camera.flip}
          >
            <IconCameraFlip size={20} />
          </button>
        </footer>
      )}
    </motion.div>,
    document.body,
  );
}
