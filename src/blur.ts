/**
 * Over a game, the STEAM menu's blur is not drawn by Steam's pages: Steam asks the Deck's compositor
 * (gamescope) to blur the game, with `Gamescope.SetBlurParams` over its own service connection, and asks it
 * to stop when the menu closes. Quick Access does not ask; Vitrum asks the same thing, in the same words, while
 * Quick Access is open over a game, and asks it to stop when Quick Access closes or Vitrum stops.
 */

const SERVICE = "Gamescope.SetBlurParams#1";
// What Steam asks for behind the STEAM menu.
const RADIUS = 32;
const FADE_MS = 300;

type Transport = {
  SendMsg(name: string, message: unknown, reply: unknown, options: { ePrivilege: number; eClientExecutionSite: number }): Promise<unknown>;
};
type SteamGlobals = {
  SteamUIStore?: { m_textFilterStore?: { m_WebUIServiceTransport?: Transport } };
  settingsStore?: { settings?: { bDisplayIsExternal?: boolean } };
};
const steam = () => globalThis as unknown as SteamGlobals;

function transport(): Transport | null {
  const found = steam().SteamUIStore?.m_textFilterStore?.m_WebUIServiceTransport;
  return found && typeof found.SendMsg === "function" ? found : null;
}

function varint(value: number): number[] {
  const bytes: number[] = [];
  while (value > 127) {
    bytes.push((value & 127) | 128);
    value = Math.floor(value / 128);
  }
  bytes.push(value);
  return bytes;
}

/**
 * The request as Steam's connection sends it: Steam names the job and numbers it, then takes the bytes (a
 * protobuf header with the job's number and name, then the body: mode, radius, fade).
 */
export function blurRequest(on: boolean) {
  const body = on ? [8, 1, 16, ...varint(RADIUS), 24, ...varint(FADE_MS)] : [8, 0];
  let kind = 0;
  let job = 0;
  let name = "";
  return {
    SetEMsg(value: number) { kind = value; },
    Hdr() {
      return {
        set_target_job_name(value: string) { name = value; },
        set_jobid_source(value: string | number) { job = Number(value) || 0; },
      };
    },
    Serialize(): Uint8Array {
      const named = Array.from(new TextEncoder().encode(name));
      const number: number[] = [];
      for (let i = 0, rest = job; i < 8; i++, rest = Math.floor(rest / 256)) number.push(rest % 256);
      const header = [0x51, ...number, 0x62, ...varint(named.length), ...named];
      const bytes = new Uint8Array(8 + header.length + body.length);
      const view = new DataView(bytes.buffer);
      view.setUint32(0, (kind | 0x80000000) >>> 0, true);
      view.setUint32(4, header.length, true);
      bytes.set(header, 8);
      bytes.set(body, 8 + header.length);
      return bytes;
    },
  };
}

// The reply carries nothing Vitrum reads.
class Reply {
  static deserializeBinaryFromReader(message: unknown) { return message; }
  toObject() { return {}; }
}

let asked = false;

/** Steam took the blur over (its STEAM menu opened): Vitrum's request is no longer standing. */
export function forgetGameBlur() { asked = false; }

/** Asks the compositor to blur the game (or to stop); false when it cannot be asked. */
export function setGameBlur(on: boolean): boolean {
  if (on === asked) return true;
  // As Steam does, no blur while the Deck shows on an external display.
  if (on && steam().settingsStore?.settings?.bDisplayIsExternal) return false;
  const connection = transport();
  if (!connection) return false;
  asked = on;
  connection.SendMsg(SERVICE, blurRequest(on), Reply, { ePrivilege: 1, eClientExecutionSite: 1 })
    .catch(error => console.warn("[Vitrum] blur request failed", error));
  return true;
}
