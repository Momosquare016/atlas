import WebSocket from 'ws';
import { randomUUID } from 'crypto';

const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const WSS_URL = `wss://speech.platform.bing.com/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken=${TRUSTED_CLIENT_TOKEN}`;
const BINARY_DELIM = 'Path:audio\r\n';

const VOICE = 'en-US-GuyNeural';
const OUTPUT_FORMAT = 'audio-24khz-48kbitrate-mono-mp3';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSSML(text: string): string {
  return `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'>` +
    `<voice name='${VOICE}'>${escapeXml(text)}</voice></speak>`;
}

export async function synthesizeSpeech(text: string): Promise<Buffer | undefined> {
  if (!text || text.length < 2) return undefined;

  return new Promise((resolve, reject) => {
    const requestId = randomUUID().replace(/-/g, '');
    const audioChunks: Buffer[] = [];
    let resolved = false;

    const ws = new WebSocket(WSS_URL, {
      headers: {
        'Origin': 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });

    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        try { ws.close(); } catch {}
        resolve(undefined);
      }
    }, 10000);

    ws.on('open', () => {
      // Send config
      ws.send(
        `Content-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n` +
        JSON.stringify({
          context: {
            synthesis: {
              audio: {
                metadataoptions: { sentenceBoundaryEnabled: false, wordBoundaryEnabled: false },
                outputFormat: OUTPUT_FORMAT,
              },
            },
          },
        })
      );

      // Send SSML request
      ws.send(
        `X-RequestId:${requestId}\r\nContent-Type:application/ssml+xml\r\nPath:ssml\r\n\r\n` +
        buildSSML(text)
      );
    });

    ws.on('message', (data: WebSocket.Data, isBinary: boolean) => {
      if (isBinary && Buffer.isBuffer(data)) {
        // Binary message — extract audio after the delimiter
        const str = data.toString('utf-8', 0, Math.min(data.length, 500));
        const delimIdx = str.indexOf(BINARY_DELIM);
        if (delimIdx >= 0) {
          const audioStart = delimIdx + BINARY_DELIM.length;
          // Find actual byte offset (headers are ASCII so byte = char)
          const headerBytes = Buffer.byteLength(str.substring(0, audioStart), 'utf-8');
          audioChunks.push(data.subarray(headerBytes));
        }
      } else {
        // Text message — check for turn.end
        const msg = data.toString();
        if (msg.includes('Path:turn.end')) {
          clearTimeout(timeout);
          resolved = true;
          try { ws.close(); } catch {}
          if (audioChunks.length > 0) {
            resolve(Buffer.concat(audioChunks));
          } else {
            resolve(undefined);
          }
        }
      }
    });

    ws.on('error', (err) => {
      console.error('Edge TTS WebSocket error:', err.message);
      clearTimeout(timeout);
      if (!resolved) {
        resolved = true;
        resolve(undefined);
      }
    });

    ws.on('close', () => {
      clearTimeout(timeout);
      if (!resolved) {
        resolved = true;
        if (audioChunks.length > 0) {
          resolve(Buffer.concat(audioChunks));
        } else {
          resolve(undefined);
        }
      }
    });
  });
}
