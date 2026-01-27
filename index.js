const net = require('net');
const https = require('https');
const nodemailer = require('nodemailer');
require('dotenv').config({ quiet: true });

const ALERT_COOLDOWN = (Number(process.env.ALERT_COOLDOWN_HOURS) || 5) * 60 * 60 * 1000;
const RETRY_DELAY_MS = (Number(process.env.RETRY_DELAY_SECONDS) || 5000);
const alertHistory = new Map();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  tls: {
    rejectUnauthorized: false
  }
});

function getOnlineList(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode)) {
        return getOnlineList(res.headers.location)
          .then(resolve)
          .catch(reject);
      }

      if (res.statusCode !== 200) {
        return reject(new Error(`Status code: ${res.statusCode}`));
      }

      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));

    }).on('error', reject);
  });
}

async function sendEmail(site) {
  try {
    await transporter.sendMail({
      from: `"Monitoring" <${process.env.SMTP_USER}>`,
      to: process.env.DESTINATION_EMAIL,
      subject: `⚠️ WARNING: Website Offline`,
      text: `WARNING, website ${site} has gone offline.`,
      html: `The website <strong>${site}</strong> went offline at ${new Date().toLocaleString()}.`,
    });
    console.log(`[SYSTEM] Alert email sent for: ${site}`);
  } catch (error) {
    console.error('[SYSTEM] Error sending email:', error);
  }
}

function checkWebsite(url) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(5000);

    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });

    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });

    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });

    socket.connect(80, url);
  });
}

async function monitoringRoutine() {
  console.log(`[SYSTEM] Starting check: ${new Date().toLocaleString()}`);

  try {
    const data = await getOnlineList(process.env.REMOTE_LIST_URL_CSV);
    const sites = data.split('\n').map(s => s.trim()).filter(s => s !== '');

    for (const site of sites) {
      let online = await checkWebsite(site);

      if (!online) {
        console.log(`[WARN] ${site} failed first check. Retrying in ${RETRY_DELAY_MS/1000}s...`);

        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));

        online = await checkWebsite(site);
      }

      if (!online) {
        console.log(`[OFFLINE] ${site} confirmed offline.`);

        const lastAlertTime = alertHistory.get(site);
        const now = Date.now();

        if (lastAlertTime && (now - lastAlertTime) < ALERT_COOLDOWN) {
          console.log(`[SUPPRESSED] Email for ${site} skipped (Alerted less than 5h ago).`);
        } else {
          await sendEmail(site);
          alertHistory.set(site, now);
        }

      } else {
        console.log(`[ONLINE] ${site}`);

        if (alertHistory.has(site)) {
          alertHistory.delete(site);
          console.log(`[RECOVERED] ${site} is back online. Alert timer reset.`);
        }
      }
    }
  } catch (error) {
    console.error('[SYSTEM] Failed to fetch remote list:', error.message);
  }
}

const intervalMinutes = Number(process.env.CHECK_INTERVAL_MINUTES) || 5;
setInterval(monitoringRoutine, intervalMinutes * 60 * 1000);

monitoringRoutine();
