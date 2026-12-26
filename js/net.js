// Online rooms through Supabase Realtime broadcast + presence. The host is the referee.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPA_URL = 'https://wbjeadlvqydsmpunvozc.supabase.co';
const SUPA_KEY = 'sb_publishable_eRaOciVYFFVARy-ZK7z9Lg_p4ywF0O2'; // public key, made to be in web pages
let client = null;
function sb() { if (!client) client = createClient(SUPA_URL, SUPA_KEY, { realtime: { params: { eventsPerSecond: 20 } } }); return client; }

const WORDS = ['KERIS', 'GAJAH', 'TOMBAK', 'LANCANG', 'HARIMAU', 'GARUDA', 'PERISAI', 'SAMURAI', 'MERDEKA', 'SULTAN', 'PANAH', 'KUDA', 'JONG', 'NAGA'];
export function newRoomCode() { return WORDS[Math.floor(Math.random() * WORDS.length)] + '-' + (10 + Math.floor(Math.random() * 90)); }
export function cleanCode(c) { return String(c || '').trim().toUpperCase().replace(/\s+/g, '-'); }

// The state of the match is squeezed before it travels: about a third of the data. Only when everybody in the room can open it (presence says z: 1).
const CAN_ZIP = typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';
const through = async (data, s) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(s)).arrayBuffer());
export async function pack(o) { const b = await through(JSON.stringify(o), new CompressionStream('deflate-raw')); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return { z: btoa(t) }; }
export async function unpack(p) { if (!p || typeof p.z !== 'string') return p; return JSON.parse(new TextDecoder().decode(await through(Uint8Array.from(atob(p.z), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')))); }

export class Room {
  // handlers: { onLobby, onStart, onSnap, onCmd, onJoin, onPick, onPresence, onHello, onStatus, onKick }
  constructor(code, me, isHost, handlers) {
    this.code = cleanCode(code); this.me = me; this.isHost = isHost; this.h = handlers; this.open = false; this.zip = false; this.outQ = this.inQ = Promise.resolve();
    this.ch = sb().channel('nus-' + this.code, { config: { broadcast: { self: false }, presence: { key: me.uid } } });
    const on = (ev, fn) => this.ch.on('broadcast', { event: ev }, (m) => { try { fn(m.payload); } catch (e) { console.warn('net handler', ev, e); } });
    on('lobby', p => !this.isHost && this.h.onLobby && this.h.onLobby(p));
    on('start', p => !this.isHost && this.h.onStart && (!p.to || p.to === me.uid) && this.h.onStart(p));
    on('snap', p => { if (this.isHost || !this.h.onSnap) return; this.inQ = this.inQ.then(() => unpack(p)).then(o => { if (!this.left) this.h.onSnap(o); }).catch(e => console.warn('net snap', e)); }); // one after the other, never out of order
    on('cmd', p => this.isHost && this.h.onCmd && this.h.onCmd(p));
    on('join', p => this.isHost && this.h.onJoin && this.h.onJoin(p));
    on('pick', p => this.isHost && this.h.onPick && this.h.onPick(p));
    on('hello', p => this.isHost && this.h.onHello && this.h.onHello(p));
    on('kick', p => !this.isHost && p.uid === me.uid && this.h.onKick && this.h.onKick(p));
    on('closed', p => !this.isHost && this.h.onKick && this.h.onKick({ reason: 'The host closed the room' }));
    this.ch.on('presence', { event: 'sync' }, () => { const st = this.ch.presenceState(); const list = Object.values(st).map(a => a[0]); this.zip = CAN_ZIP && list.length > 0 && list.every(p => p.z === 1); this.h.onPresence && this.h.onPresence(list); });
    this.ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') this.open = true;
      this.h.onStatus && this.h.onStatus(status);
      if (status === 'SUBSCRIBED') await this.ch.track({ uid: me.uid, name: me.name, host: isHost, z: CAN_ZIP ? 1 : 0 });
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') this.open = false;
    });
  }
  send(event, payload) { if (!this.open) return false; this.ch.send({ type: 'broadcast', event, payload }); return true; }
  // the match itself: squeezed when the whole room can read it
  sendSnap(snap) { if (!this.open) return false; if (!this.zip) return this.send('snap', snap); this.outQ = this.outQ.then(() => pack(snap)).then(p => this.send('snap', p)).catch(e => { console.warn('net pack', e); this.zip = false; this.send('snap', snap); }); return true; }
  async leave() { this.left = true; try { if (this.isHost) this.send('closed', {}); await this.ch.untrack(); await sb().removeChannel(this.ch); } catch (e) { } this.open = false; }
}
