import { MARKER_ID } from '../core/Config.js';
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
let detector;
// Returns the marker's centre and radius in screen pixels, or null when it is not seen.
export function findMarker(video) {
  if (!video.videoWidth) return null;
  detector ||= new window.AR.Detector({ dictionaryName: 'ARUCO' });
  canvas.width = 480; canvas.height = Math.round(480 * video.videoHeight / video.videoWidth);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const m = detector.detect(ctx.getImageData(0, 0, canvas.width, canvas.height)).find(x => x.id === MARKER_ID);
  if (!m) return null;
  const s = Math.max(innerWidth / canvas.width, innerHeight / canvas.height);
  const c = m.corners, avg = k => c.reduce((t, p) => t + p[k], 0) / 4;
  return {
    x: avg('x') * s + (innerWidth - canvas.width * s) / 2,
    y: avg('y') * s + (innerHeight - canvas.height * s) / 2,
    r: Math.hypot(c[0].x - c[2].x, c[0].y - c[2].y) * s / 2,
  };
}
