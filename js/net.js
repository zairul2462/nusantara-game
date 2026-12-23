// Online rooms through Supabase Realtime broadcast + presence. The host is the referee.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPA_URL = 'https://wbjeadlvqydsmpunvozc.supabase.co';
const SUPA_KEY = 'sb_publishable_eRaOciVYFFVARy-ZK7z9Lg_p4ywF0O2'; // public key, made to be in web pages
let client = null;
function sb() { if (!client) client = createClient(SUPA_URL, SUPA_KEY, { realtime: { params: { eventsPerSecond: 20 } } }); return client; }

const WORDS = ['KERIS', 'GAJAH', 'TOMBAK', 'LANCANG', 'HARIMAU', 'GARUDA', 'PERISAI', 'SAMURAI', 'MERDEKA', 'SULTAN', 'PANAH', 'KUDA', 'JONG', 'NAGA'];
export function newRoomCode() { return WORDS[Math.floor(Math.random() * WORDS.length)] + '-' + (10 + Math.floor(Math.random() * 90)); }
export function cleanCode(c) { return String(c || '').trim().toUpperCase().replace(/\s+/g, '-'); }

export class Room {
  // handlers: { onLobby, onStart, onSnap, onCmd, onJoin, onPick, onPresence, onHello, onStatus, onKick }
  constructor(code, me, isHost, handlers) {
    this.code = cleanCode(code); this.me = me; this.isHost = isHost; this.h = handlers; this.open = false;
    this.ch = sb().channel('nus-' + this.code, { config: { broadcast: { self: false }, presence: { key: me.uid } } });
    const on = (ev, fn) => this.ch.on('broadcast', { event: ev }, (m) => { try { fn(m.payload); } catch (e) { console.warn('net handler', ev, e); } });
    on('lobby', p => !this.isHost && this.h.onLobby && this.h.onLobby(p));
    on('start', p => !this.isHost && this.h.onStart && (!p.to || p.to === me.uid) && this.h.onStart(p));
    on('snap', p => !this.isHost && this.h.onSnap && this.h.onSnap(p));
    on('cmd', p => this.isHost && this.h.onCmd && this.h.onCmd(p));
    on('join', p => this.isHost && this.h.onJoin && this.h.onJoin(p));
    on('pick', p => this.isHost && this.h.onPick && this.h.onPick(p));
    on('hello', p => this.isHost && this.h.onHello && this.h.onHello(p));
    on('kick', p => !this.isHost && p.uid === me.uid && this.h.onKick && this.h.onKick(p));
    on('closed', p => !this.isHost && this.h.onKick && this.h.onKick({ reason: 'The host closed the room' }));
    this.ch.on('presence', { event: 'sync' }, () => { const st = this.ch.presenceState(); const list = Object.values(st).map(a => a[0]); this.h.onPresence && this.h.onPresence(list); });
    this.ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') this.open = true;
      this.h.onStatus && this.h.onStatus(status);
      if (status === 'SUBSCRIBED') await this.ch.track({ uid: me.uid, name: me.name, host: isHost });
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') this.open = false;
    });
  }
  send(event, payload) { if (!this.open) return false; this.ch.send({ type: 'broadcast', event, payload }); return true; }
  async leave() { try { if (this.isHost) this.send('closed', {}); await this.ch.untrack(); await sb().removeChannel(this.ch); } catch (e) { } this.open = false; }
}
