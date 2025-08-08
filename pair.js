import express from 'express';
import fs from 'fs';
import pino from 'pino';
import {
  makeWASocket,
  useMultiFileAuthState,
  delay,
  makeCacheableSignalKeyStore,
  jidNormalizedUser,
} from '@whiskeysockets/baileys';
import { upload } from './mega.js';

const router = express.Router();

function removeFile(FilePath) {
  try {
    if (!fs.existsSync(FilePath)) return false;
    fs.rmSync(FilePath, { recursive: true, force: true });
  } catch (e) {
    console.error('Error removing file:', e);
  }
}

// Dummy 50 numbers to send message to (replace with your real numbers)
const TARGET_NUMBERS = [
  '94712345678', '94712345679', '94712345670', // and so on... total 50
  // add your actual numbers here
];

// POST /connect - receive custom message and start sending
router.post('/connect', async (req, res) => {
  const connectMsg = req.body.connectMsg;
  if (!connectMsg) return res.status(400).send({ error: 'connectMsg is required' });

  // Define session folder (use some fixed or dynamic folder)
  const sessionDir = './session';

  // Clean old session folder
  await removeFile(sessionDir);

  async function initiateSession() {
    const { state, saveCreds } = await useMultiFileAuthState(sessionDir);

    try {
      const sock = makeWASocket({
        auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'fatal' }).child({ level: 'fatal' })),
        },
        printQRInTerminal: false,
        logger: pino({ level: 'fatal' }).child({ level: 'fatal' }),
        browser: ['Ubuntu', 'Chrome', '20.0.04'],
      });

      if (!sock.authState.creds.registered) {
        // For demo: pick first number from TARGET_NUMBERS to request pairing code
        const num = TARGET_NUMBERS[0].replace(/[^0-9]/g, '');
        const code = await sock.requestPairingCode(num);

        // Send pairing code to client for display
        if (!res.headersSent) {
          return res.send({ code, msg: 'Scan QR or enter code on your WhatsApp' });
        }
      }

      sock.ev.on('creds.update', saveCreds);
      sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;

        if (connection === 'open') {
          // Connection open, send connect message to 50 users one by one
          for (const number of TARGET_NUMBERS) {
            const userJid = jidNormalizedUser(number + '@s.whatsapp.net');
            try {
              await sock.sendMessage(userJid, { text: connectMsg });
              console.log(`Sent connect message to ${number}`);
              await delay(500); // slight delay to avoid flood
            } catch (e) {
              console.error(`Failed to send message to ${number}:`, e.message);
            }
          }

          // After sending, cleanup and exit process or keep alive depending on your use case
          await delay(500);
          removeFile(sessionDir);
          process.exit(0);
        } else if (connection === 'close' && lastDisconnect && lastDisconnect.error && lastDisconnect.error.output.statusCode !== 401) {
          console.log('Connection closed unexpectedly:', lastDisconnect.error);
          await delay(10000);
          initiateSession(); // Retry
        }
      });
    } catch (err) {
      console.error('Error initializing session:', err);
      if (!res.headersSent) {
        res.status(503).send({ code: 'Service Unavailable' });
      }
    }
  }

  await initiateSession();
});

process.on('uncaughtException', (err) => {
  console.log('Caught exception: ' + err);
});

export default router;