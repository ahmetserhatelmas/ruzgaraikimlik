const STREAM_CUSTOMER = "customer-49w1hhkztwb70rbk";

export function streamEmbedUrl(uid: string) {
  return `https://${STREAM_CUSTOMER}.cloudflarestream.com/${uid}/iframe`;
}

export function streamAudioUrl(uid: string) {
  return `https://${STREAM_CUSTOMER}.cloudflarestream.com/${uid}/downloads/default.mp4`;
}
