/**
 * drloChannelService.ts — client de la fonction serveur drlo-channels (« Chaînes » de Dr Lô).
 */
import { authedFetch } from '../utils/authedFetch';
import type { Counts, Level, Reaction } from './drloBroadcastService';

export interface ChannelRules { tests?: { scaleId: string; levels?: Level[] }[]; totems?: string[]; minAge?: number }
/** Ce qui manque à une personne pour entrer (calculé par le serveur). */
export type Missing =
  | { kind: 'test'; scaleId: string; levels?: Level[] }
  | { kind: 'level'; scaleId: string; levels: Level[] }
  | { kind: 'totem'; totems: string[]; known: boolean }
  | { kind: 'age'; minAge: number; known: boolean }
  | { kind: 'balance'; need: number; have: number }
  /** Test réservé à l'autre genre (fonction érectile / fonction sexuelle féminine) : la chaîne n'est pas ouverte à ce profil, rien à faire pour entrer. */
  | { kind: 'reserved'; scaleId: string; gender: 'homme' | 'femme' };

export { CHANNEL_CATEGORIES, MAX_CHANNEL_CATEGORIES, categoryLabel } from '../utils/channelCategories';

/** Qui anime la chaîne : Dr Lô, ou le professionnel qui l'a créée. */
export interface ChannelHost { name: string; title: string; pro: boolean }
export interface AdminChannel {
  host?: ChannelHost;
  id: string; name: string; description: string; price: number; framingText: string; requireFramingAck: boolean;
  rules: ChannelRules; categories: string[]; status: 'active' | 'archived'; memberCount: number; createdAt: number; photoUrl: string | null;
}
export interface Channel {
  host?: ChannelHost;
  id: string; name: string; description: string; price: number; rules: ChannelRules; categories: string[]; archived: boolean; memberCount: number; photoUrl: string | null;
  member: boolean; joinedAt: number | null; muted: boolean; eligible: boolean; missing: Missing[];
  requireFramingAck: boolean; hasFraming: boolean; framingText?: string;
  /** Nouveautés pour un membre : publications pas encore ouvertes, réponses de Dr Lô à ses commentaires. */
  news?: { posts: number; replies: number };
}
export interface ChannelsNews { badge: number; byChannel: Record<string, { posts: number; replies: number }> }
export interface ChannelsActivity { badge: number; distress: number; byChannel: Record<string, { members: number; comments: number; replies: number }> }
export interface ChannelInput {
  id?: string; name?: string; description?: string; price?: number; framingText?: string; requireFramingAck?: boolean;
  rules?: ChannelRules; categories?: string[]; status?: 'active' | 'archived'; photo?: { data: string; mime: string }; removePhoto?: boolean;
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const res = await authedFetch('/.netlify/functions/drlo-channels', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallback = res.status === 413 ? 'La photo est trop lourde.' : `Erreur ${res.status}`;
    throw Object.assign(new Error((data as { error?: string }).error ?? fallback), { status: res.status, data });
  }
  return data as T;
}

// Espace Dr Lô
export const listAdminChannels = () => call<{ items: AdminChannel[] }>({ action: 'drlo_list' });
/** Supprime pour de bon la chaîne, ses publications, commentaires, membres et fichiers. `confirmName` = le nom exact. */
export const deleteChannel = (id: string, confirmName: string) => call<{ ok: boolean; deleted: { posts: number; comments: number; members: number } }>({ action: 'drlo_delete', id, confirmName });
export const saveChannel = (c: ChannelInput) => call<{ ok: boolean; channel: AdminChannel }>({ action: 'drlo_save', ...c });

// Personne connectée
export const listChannels = () => call<{ items: Channel[]; balance: number; badge?: number }>({ action: 'list' });
export const getChannelNews = () => call<ChannelsNews>({ action: 'news' });
export const muteChannel = (id: string, muted: boolean) => call<{ ok: boolean; muted: boolean }>({ action: 'mute', id, muted });
export const getChannelActivity = () => call<ChannelsActivity>({ action: 'drlo_activity' });
export const markChannelsSeen = () => call<{ ok: boolean }>({ action: 'drlo_seen' });
export const getChannel = (id: string) => call<{ channel: Channel; balance: number }>({ action: 'detail', id });
export const joinChannel = (id: string, ack: boolean) => call<{ ok: boolean; paid: number }>({ action: 'join', id, ack });
export const leaveChannel = (id: string) => call<{ ok: boolean }>({ action: 'leave', id });

// ───────── Publications (fonction drlo-channel-posts) ─────────
export interface VoiceClip { data: string; mime: string; durationSec: number }
export interface AdminPost {
  id: string; channelId: string; title: string; text: string; hasAudio: boolean; audioSec: number; audioUrl: string | null; preview: boolean; commentsOpen: boolean; createdAt: number; practiceIds?: string[];
  stats: { views: number; listens: number; reactions: Counts; comments: number };
}
/** Une publication côté personne : verrouillée = ni texte ni lien d'écoute. */
export interface ChannelPost {
  id: string; at: number; preview: boolean; locked: boolean; hasAudio: boolean; audioSec: number; commentsOpen: boolean; counts: Counts; comments: number;
  mine: Reaction | null; seen: boolean; title?: string; text?: string; audioUrl?: string | null; practiceIds?: string[];
}
export type AudienceKind = 'all' | 'seen' | 'listened' | 'unseen';
export interface MemberRow { name: string; at: number }

async function callPosts<T>(body: Record<string, unknown>): Promise<T> {
  const res = await authedFetch('/.netlify/functions/drlo-channel-posts', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallback = res.status === 413 ? 'Le vocal est trop lourd pour être envoyé. Fais-en un plus court.' : `Erreur ${res.status}`;
    throw Object.assign(new Error((data as { error?: string }).error ?? fallback), { status: res.status });
  }
  return data as T;
}

// Espace Dr Lô
export const createPost = (p: { channelId: string; title?: string; text?: string; audio?: VoiceClip; preview?: boolean; commentsOpen?: boolean; notify?: boolean; practiceIds?: string[] }) => callPosts<{ ok: boolean; post: AdminPost }>({ action: 'post_create', ...p });
export const listPosts = (channelId: string) => callPosts<{ items: AdminPost[] }>({ action: 'post_list', channelId });
export const updatePost = (id: string, p: { title?: string; text?: string; preview?: boolean; commentsOpen?: boolean; practiceIds?: string[] }) => callPosts<{ ok: boolean; post: AdminPost }>({ action: 'post_update', id, ...p });
export const deletePost = (id: string) => callPosts<{ ok: boolean }>({ action: 'post_delete', id });
export const getMembers = (channelId: string, o: { postId?: string; kind?: AudienceKind; after?: string | null; q?: string } = {}) =>
  callPosts<{ items: MemberRow[]; next: string | null }>({ action: 'audience', channelId, kind: o.kind ?? 'all', postId: o.postId, after: o.after ?? undefined, q: o.q || undefined });

// Personne connectée
export const getFeed = (channelId: string) => callPosts<{ member: boolean; posts: ChannelPost[] }>({ action: 'feed', channelId });
export const markPostsSeen = (channelId: string, ids: string[]) => callPosts<{ ok: boolean }>({ action: 'seen', channelId, ids });
export const markPostListened = (id: string) => callPosts<{ ok: boolean }>({ action: 'listen', id });
export const reactToPost = (id: string, reaction: Reaction | null) => callPosts<{ ok: boolean; reaction: Reaction | null; counts: Counts }>({ action: 'react', id, reaction });

// ───────── Commentaires (fonction drlo-channel-comments) ─────────
import type { AdminComment, IdentityMode, PublicComment } from './drloBroadcastService';
async function callComments<T>(body: Record<string, unknown>): Promise<T> {
  const res = await authedFetch('/.netlify/functions/drlo-channel-comments', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const fallback = res.status === 413 ? 'Le vocal est trop lourd pour être envoyé. Fais-en un plus court.' : `Erreur ${res.status}`;
    throw Object.assign(new Error((data as { error?: string }).error ?? fallback), { status: res.status });
  }
  return data as T;
}
// Membre
export const getPostComments = (postId: string) => callComments<{ open: boolean; items: PublicComment[] }>({ action: 'comments', postId });
export const addPostComment = (postId: string, text: string, mode: IdentityMode, pseudo?: string) =>
  callComments<{ ok: boolean; published: boolean; support?: boolean }>({ action: 'comment_add', postId, text, mode, pseudo });
export const reportPostComment = (commentId: string) => callComments<{ ok: boolean }>({ action: 'comment_report', commentId });
export const deletePostComment = (commentId: string) => callComments<{ ok: boolean }>({ action: 'comment_delete', commentId });
export const followUpPostComment = (commentId: string, text: string) =>
  callComments<{ ok: boolean; published: boolean; support?: boolean }>({ action: 'comment_followup', commentId, text });
// Espace Dr Lô
export const adminPostComments = (postId: string) => callComments<{ items: AdminComment[] }>({ action: 'comments_list', postId });
export const adminPostCommentAct = (commentId: string, action: 'hide' | 'pin' | 'close', value: boolean) =>
  callComments<{ ok: boolean }>({ action: `comment_${action}`, commentId, ...(action === 'hide' ? { hidden: value } : action === 'pin' ? { pinned: value } : { closed: value }) });
export const replyPostComment = (commentId: string, text: string, audio?: VoiceClip) => callComments<{ ok: boolean }>({ action: 'comment_reply', commentId, text, audio });
export const editPostReply = (commentId: string, index: number, edit: { text: string; audio?: VoiceClip; removeAudio?: boolean }) =>
  callComments<{ ok: boolean }>({ action: 'comment_edit', commentId, index, ...edit });

// ───────── Lien d'invitation (public, sans connexion) ─────────
export interface PublicChannel { id: string; name: string; description: string; price: number; memberCount: number; minAge: number | null; testCount: number; hasTotems: boolean; imageUrl: string | null }
export async function getPublicChannel(id: string): Promise<PublicChannel | null> {
  const res = await fetch(`/.netlify/functions/channel-share?id=${encodeURIComponent(id)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Impossible de charger cette chaîne pour le moment.');
  return res.json();
}
/** La vitrine des chaînes (rubrique Le cas du soir) : les titres des épisodes seulement, rien à ouvrir. */
export interface ChaineVitrine { id: string; name: string; description: string; imageUrl: string | null; episodes: { n: number; title: string; at: number; hasAudio: boolean; audioSec: number }[] }
export async function getChainesVitrine(): Promise<ChaineVitrine[]> {
  const res = await fetch('/.netlify/functions/channel-share?list=1');
  if (!res.ok) throw new Error('Chaînes indisponibles');
  return ((await res.json()) as { items?: ChaineVitrine[] }).items ?? [];
}
/** Adresse à envoyer : elle ouvre la carte de la chaîne (et un bel aperçu dans WhatsApp). */
export const channelInviteUrl = (id: string) => `${window.location.origin}/c/${id}`;

// ───────── Discussion entre membres (fonction drlo-channel-chat) ─────────
export interface ChatMessage { id: string; name: string; totem?: string | null; official: boolean; text: string; at: number; mine: boolean; hidden: boolean }
async function callChat<T>(body: Record<string, unknown>): Promise<T> {
  const res = await authedFetch('/.netlify/functions/drlo-channel-chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error((data as { error?: string }).error ?? `Erreur ${res.status}`), { status: res.status });
  return data as T;
}
export const listChatMessages = (channelId: string) => callChat<{ items: ChatMessage[]; staff: boolean }>({ action: 'list', channelId });
export const sendChatMessage = (channelId: string, text: string, mode: IdentityMode, pseudo?: string, asDrLo?: boolean) =>
  callChat<{ ok: boolean; published: boolean; support?: boolean }>({ action: 'send', channelId, text, mode, pseudo, asDrLo });
export const reportChatMessage = (channelId: string, messageId: string) => callChat<{ ok: boolean }>({ action: 'report', channelId, messageId });
export const deleteChatMessage = (channelId: string, messageId: string) => callChat<{ ok: boolean }>({ action: 'delete', channelId, messageId });
