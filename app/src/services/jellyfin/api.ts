import { APP_NAME } from '../../brand';
import { serverAddress } from '../home-assistant/address';

/** "192.168.0.10" becomes "http://192.168.0.10:8096". Null if it makes no sense. */
export function jellyfinAddress(text: string): string | null {
  return serverAddress(text, '8096');
}

/** How Jellyfin knows who is asking: one device per TV, kept between sign-ins. */
export function authorization(deviceId: string, token?: string): string {
  const fields = [
    `Client="${APP_NAME}"`,
    'Device="Samsung TV"',
    `DeviceId="${deviceId}"`,
    `Version="${__VERSION__}"`,
  ];
  if (token) fields.push(`Token="${token}"`);
  return `MediaBrowser ${fields.join(', ')}`;
}

/** What Jellyfin sends about a movie or an episode, as far as it matters here. */
export interface RawItem {
  Id: string;
  Name?: string;
  Type?: string;
  SeriesId?: string;
  SeriesName?: string;
  ParentIndexNumber?: number;
  IndexNumber?: number;
  ProductionYear?: number;
  RunTimeTicks?: number;
  ImageTags?: { Primary?: string };
  SeriesPrimaryImageTag?: string;
  UserData?: { PlaybackPositionTicks?: number; PlayedPercentage?: number };
}

export interface MediaItem {
  id: string;
  title: string;
  /** The episode, or the year. */
  detail: string;
  /** Where to start again, in seconds. Zero for the beginning. */
  resumeAt: number;
  /** 0 to 100. Zero when it was never started. */
  progress: number;
  /** A poster: the series' one for an episode. Null if there is none. */
  image: string | null;
}

const TICKS_PER_SECOND = 10000000;

export function itemFrom(url: string, raw: RawItem): MediaItem {
  const isEpisode = raw.Type === 'Episode' && !!raw.SeriesId;
  const season = raw.ParentIndexNumber;
  const episode = raw.IndexNumber;
  const numbers =
    season !== undefined && episode !== undefined ? `T${season} · E${episode} · ` : '';
  const user = raw.UserData || {};
  let image: string | null = null;
  if (isEpisode && raw.SeriesPrimaryImageTag) image = posterUrl(url, raw.SeriesId!);
  else if (raw.ImageTags && raw.ImageTags.Primary) image = posterUrl(url, raw.Id);
  return {
    id: raw.Id,
    title: (isEpisode ? raw.SeriesName : raw.Name) || raw.Name || '',
    detail: isEpisode
      ? `${numbers}${raw.Name || ''}`
      : raw.ProductionYear
        ? `${raw.ProductionYear}`
        : '',
    resumeAt: Math.floor((user.PlaybackPositionTicks || 0) / TICKS_PER_SECOND),
    progress: Math.round(user.PlayedPercentage || 0),
    image,
  };
}

/** Small enough for a card. Jellyfin serves pictures without a token. */
export function posterUrl(url: string, id: string): string {
  return `${url}/Items/${id}/Images/Primary?fillHeight=330&quality=85`;
}

const FIELDS = 'Fields=PrimaryImageAspectRatio&EnableImageTypes=Primary&ImageTypeLimit=1';

export function resumePath(userId: string, limit: number): string {
  return `/Users/${userId}/Items/Resume?Limit=${limit}&MediaTypes=Video&${FIELDS}`;
}

export function latestPath(userId: string, limit: number): string {
  return `/Users/${userId}/Items/Latest?Limit=${limit}&IncludeItemTypes=Movie,Episode&GroupItems=false&${FIELDS}`;
}

/** How a video reaches the player: as it is, or turned into something the TV surely plays. */
export interface Stream {
  url: string;
  method: 'DirectPlay' | 'Transcode';
  mediaSourceId: string;
  playSessionId: string;
}

export interface StreamRequest {
  url: string;
  itemId: string;
  mediaSourceId: string;
  token: string;
  deviceId: string;
  playSessionId: string;
}

export function directStream({
  url,
  itemId,
  mediaSourceId,
  token,
  playSessionId,
}: StreamRequest): Stream {
  const query = `static=true&MediaSourceId=${mediaSourceId}&PlaySessionId=${playSessionId}&ApiKey=${token}`;
  return {
    url: `${url}/Videos/${itemId}/stream?${query}`,
    method: 'DirectPlay',
    mediaSourceId,
    playSessionId,
  };
}

/**
 * HLS, which the TV plays by itself. H.264 and AAC in stereo: the least work for any server.
 * The whole length is in the list, so the player starts where it was as with any other video.
 */
export function transcodedStream(request: StreamRequest): Stream {
  const { url, itemId, mediaSourceId, token, deviceId, playSessionId } = request;
  const query = [
    `MediaSourceId=${mediaSourceId}`,
    `DeviceId=${encodeURIComponent(deviceId)}`,
    `PlaySessionId=${playSessionId}`,
    'VideoCodec=h264',
    'AudioCodec=aac',
    'TranscodingMaxAudioChannels=2',
    'SegmentContainer=ts',
    'MaxStreamingBitrate=20000000',
    `ApiKey=${token}`,
  ].join('&');
  return {
    url: `${url}/Videos/${itemId}/master.m3u8?${query}`,
    method: 'Transcode',
    mediaSourceId,
    playSessionId,
  };
}

export function ticks(seconds: number): number {
  return Math.floor(seconds * TICKS_PER_SECOND);
}

/** Jellyfin's own app for Tizen, which opens nothing in particular when asked. */
export const JELLYFIN_APP_ID = 'AprZAARz4r.Jellyfin';

/** "1:05:09", or "5:09" under an hour. */
export function clock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const two = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = two(whole % 60);
  return hours ? `${hours}:${two(minutes)}:${rest}` : `${minutes}:${rest}`;
}
