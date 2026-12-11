/**
 * ============================================================================
 * TunjukinBasa-AI - Core Logic (Computer Vision BISINDO + TTS & STT Medis)
 * ============================================================================
 * Indeks Landmark Tangan MediaPipe (21 Titik):
 * 0: WRIST (Pergelangan)
 * 1-4: THUMB (1: CMC, 2: MCP, 3: IP, 4: TIP/Ujung Ibu Jari)
 * 5-8: INDEX (5: MCP, 6: PIP, 7: DIP, 8: TIP/Ujung Telunjuk)
 * 9-12: MIDDLE (9: MCP, 10: PIP, 11: DIP, 12: TIP/Ujung Jari Tengah)
 * 13-16: RING (13: MCP, 14: PIP, 15: DIP, 16: TIP/Ujung Jari Manis)
 * 17-20: PINKY (17: MCP, 18: PIP, 19: DIP, 20: TIP/Ujung Kelingking)
 */

// --- Elemen DOM ---
const videoElement = document.getElementById('input-video');
const canvasElement = document.getElementById('output-canvas');
const canvasCtx = canvasElement.getContext('2d');
const cameraPlaceholder = document.getElementById('camera-placeholder');
const btnToggleCam = document.getElementById('btn-toggle-cam');
const detectionModeSelect = document.getElementById('detection-mode');
const statusDot = document.getElementById('ai-status-dot');
const statusText = document.getElementById('ai-status-text');
const handCountInfo = document.getElementById('hand-count-info');
const systemAlert = document.getElementById('system-alert');

const currentDetectionEl = document.getElementById('current-detection');
const holdBarEl = document.getElementById('hold-bar');
const holdPercentEl = document.getElementById('hold-percent');

const translatedTextEl = document.getElementById('translated-text');
const btnSpace = document.getElementById('btn-space');
const btnBackspace = document.getElementById('btn-backspace');
const btnClear = document.getElementById('btn-clear');
const btnSpeak = document.getElementById('btn-speak');
const phraseButtons = document.querySelectorAll('.phrase-btn');

const btnMic = document.getElementById('btn-mic');
const medicTranscriptEl = document.getElementById('medic-transcript');

const btnGuide = document.getElementById('btn-guide');
const btnCloseGuide = document.getElementById('btn-close-guide');
const guideModal = document.getElementById('guide-modal');
const guideVocabList = document.getElementById('guide-vocab-list');
const guideAlphabetList = document.getElementById('guide-alphabet-list');
const tabButtons = document.querySelectorAll('.tab-btn');

// --- State Aplikasi ---
let camera = null;
let isCameraRunning = false;
let lastDetectedLabel = '';
let holdStartTime = 0;
let itemLocked = false;
const HOLD_DURATION_MS = 1500; // 1.5 detik menahan gestur untuk mengunci huruf/kata

// Buffer riwayat koordinat untuk gestur dinamis/bergerak (J, R, Y, Z & kosakata gerak)
const MAX_TRAJECTORY_POINTS = 28;
let pinkyTrajectory = [];
let indexTrajectory = [];
let wristTrajectory = [];
let pinchHistory = [];

// --- Referensi Alfabet BISINDO A-Z ---
const ALPHABET_GUIDE = [
  { char: 'A', desc: '2 tangan: Ujung ibu jari & telunjuk saling bertemu di atas membentuk atap segitiga, pangkal telapak berhadapan di bawah.' },
  { char: 'B', desc: '2 tangan: Satu tangan tegak vertikal, tangan lainnya menempel miring membentuk sisi atap segitiga.' },
  { char: 'C', desc: '1 tangan: Telunjuk melengkung di atas dan ibu jari melengkung di bawah membentuk huruf C.' },
  { char: 'D', desc: '2 tangan: Satu telunjuk tegak vertikal sebagai tiang, jari tangan lain menyentuh atas & bawah membentuk lengkungan D.' },
  { char: 'E', desc: '1 tangan: Jari-jari dijulurkan mendatar ke samping dengan sedikit tekukan menyerupai cabang E.' },
  { char: 'F', desc: '2 tangan: Satu tangan mengarah mendatar horizontal, telunjuk tangan lain tegak di bawah menopang palang F.' },
  { char: 'G', desc: '2 tangan: Kedua tangan mengepal/menggenggam dan saling mengait/menyentuh di bagian atas.' },
  { char: 'H', desc: '2 tangan berhadapan: Telunjuk kiri tegak, telunjuk & jari tengah kanan mendatar menyentuh bagian tengah membentuk H.' },
  { char: 'I', desc: '1 tangan: Mengepal dengan hanya jari kelingking mengarah lurus ke atas.' },
  { char: 'J', desc: '1 tangan (Dinamis): Mulai dari pose I (kelingking ke atas), bergerak melengkung ke bawah dan ke samping membentuk huruf J.' },
  { char: 'K', desc: '2 tangan: Telunjuk kanan ke atas/depan disentuh jari tangan kiri membentuk sudut huruf K.' },
  { char: 'L', desc: '1 tangan: Ibu jari mendatar ke samping dan jari telunjuk tegak lurus ke atas (90 derajat).' },
  { char: 'M', desc: '2 tangan: Satu telapak tangan terbuka bersentuhan dengan 3 jari tangan lainnya mengarah ke atas membentuk gelombang M.' },
  { char: 'N', desc: '2 tangan: Mirip M, namun hanya menggunakan 2 jari yang mengarah ke atas.' },
  { char: 'O', desc: '1 tangan: Ujung telunjuk & ibu jari bertemu membentuk lingkaran O, jari lainnya terangkat ke atas.' },
  { char: 'P', desc: '2 tangan: Satu jari berdiri tegak, tangan lainnya menyentuh bagian atas dan tengah membentuk setengah lingkaran P.' },
  { char: 'Q', desc: '2 tangan: Satu tangan membentuk lingkaran di atas, dihubungkan jari tangan lain menggantung di bawah sebagai ekor Q.' },
  { char: 'R', desc: '1 tangan (Dinamis): Ujung telunjuk & ibu jari bertemu lalu membuat gerakan singkat seperti menjentikkan jari.' },
  { char: 'S', desc: '2 tangan: Saling bertemu membentuk rangka/lengkungan S dengan ujung telunjuk & ibu jari saling mengait.' },
  { char: 'T', desc: '2 tangan: Satu telunjuk tegak ke atas, telunjuk tangan lain diletakkan mendatar tepat di atas ujungnya membentuk T.' },
  { char: 'U', desc: '1 tangan: Jari telunjuk dan jari tengah mengacung rapat lurus ke atas.' },
  { char: 'V', desc: '1 tangan: Jari telunjuk dan jari tengah mengacung ke atas dan direnggangkan membentuk huruf V.' },
  { char: 'W', desc: '2 tangan: Diangkat dengan jari-jari terbuka ke atas membentuk puncak segitiga di tengah menyerupai W.' },
  { char: 'X', desc: '2 tangan: Kedua jari telunjuk saling menyilang di tengah membentuk tanda silang X.' },
  { char: 'Y', desc: '1 tangan (Dinamis): Ibu jari & telunjuk melengkung di atas disertai gerakan turun vertikal membentuk Y.' },
  { char: 'Z', desc: '1 tangan (Dinamis): Jari telunjuk bergerak mengikuti lintasan zig-zag (kanan -> diagonal kiri bawah -> kanan) membentuk Z.' }
];

// --- Referensi Kosakata & Isyarat Tematik BISINDO (Medis & Sehari-hari) ---
const VOCAB_GUIDE = [
  { cat: 'Salam & Nama', word: 'Halo', desc: 'Telapak tangan terbuka melambai ramah atau digerakkan ke samping/atas.' },
  { cat: 'Salam & Nama', word: 'Saya', desc: 'Telunjuk atau telapak tangan mengarah ke dada/diri sendiri.' },
  { cat: 'Salam & Nama', word: 'Nama', desc: 'Jari-jari dirapatkan dan digerakkan ke depan/samping.' },
  { cat: 'Salam & Nama', word: 'Ulang', desc: 'Gerakan memutar/melengkung berulang menunjukkan mengulang isyarat.' },
  { cat: 'Tanya & Respon', word: 'Apa', desc: 'Telapak tangan terbuka mengarah ke atas dengan gestur bertanya.' },
  { cat: 'Tanya & Respon', word: 'Siapa', desc: 'Telunjuk bergerak melingkar/menyamping di depan wajah/dagu.' },
  { cat: 'Tanya & Respon', word: 'Betul', desc: 'Ibu jari mengacung ke atas dan bergerak tegas.' },
  { cat: 'Tanya & Respon', word: 'Salah', desc: 'Jari/tangan bergerak menyilang/menolak.' },
  { cat: 'Tanya & Respon', word: 'Lagi', desc: 'Jari-jari mengarah ke depan/atas menunjukkan tambahan atau pengulangan.' },
  { cat: 'Status & Keinginan', word: 'Tidak', desc: 'Telapak tangan terbuka ke depan dengan gerakan menolak/mengibas.' },
  { cat: 'Status & Keinginan', word: 'Bukan', desc: 'Telapak tangan terbuka ke depan menegaskan penyangkalan.' },
  { cat: 'Status & Keinginan', word: 'Sudah', desc: 'Telapak tangan terbuka bergerak ke samping/luar.' },
  { cat: 'Status & Keinginan', word: 'Belum', desc: 'Jari-jari membentuk lingkaran/kuncup dengan gerakan ringan.' },
  { cat: 'Status & Keinginan', word: 'Mau', desc: 'Telapak tangan terbuka bergerak ke arah depan/bawah.' },
  { cat: 'Status & Keinginan', word: 'Tidak-mau', desc: 'Gerakan tangan menolak menjauh dari tubuh.' },
  { cat: 'Kondisi & Konsumsi', word: 'Sakit / Tidak-enak', desc: 'Menunjuk/menyentuh area tubuh yang tidak nyaman atau ekspresi tidak nyaman.' },
  { cat: 'Kondisi & Konsumsi', word: 'Pusing / Mual', desc: 'Gestur di area kepala/wajah atau konsumsi untuk menggambarkan rasa tidak nyaman.' },
  { cat: 'Waktu & Hari', word: 'Pagi / Siang / Sore / Malam', desc: 'Posisi tangan relatif terhadap ketinggian vertikal/horizon menandakan waktu.' },
  { cat: 'Waktu & Hari', word: 'Sekarang / Besok / Kemarin', desc: 'Arah gerak tangan ke bawah/depan (sekarang), ke depan (besok), atau ke belakang (kemarin).' },
  { cat: 'Komunikasi & Apresiasi', word: 'Bahasa isyarat', desc: 'Gerakan kedua tangan/jari di depan tubuh yang saling berinteraksi.' },
  { cat: 'Komunikasi & Apresiasi', word: 'Terima kasih', desc: 'Jari-jari menyentuh area dagu/mulut lalu bergerak ke depan.' }
];

// Render Kamus & Panduan ke Modal
function renderGuides() {
  guideVocabList.innerHTML = VOCAB_GUIDE.map(
    (item) => `
      <div class="guide-card">
        <span class="category-pill">${item.cat}</span>
        <strong>${item.word}</strong>
        <p>${item.desc}</p>
      </div>
    `
  ).join('');

  guideAlphabetList.innerHTML = ALPHABET_GUIDE.map(
    (item) => `
      <div class="guide-card">
        <span class="category-pill">Alfabet BISINDO</span>
        <strong>Huruf ${item.char}</strong>
        <p>${item.desc}</p>
      </div>
    `
  ).join('');
}
renderGuides();

// Tab switching di Modal
tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    tabButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.getAttribute('data-tab');
    if (tab === 'vocab') {
      guideVocabList.classList.remove('hidden');
      guideAlphabetList.classList.add('hidden');
    } else {
      guideVocabList.classList.add('hidden');
      guideAlphabetList.classList.remove('hidden');
    }
  });
});

btnGuide.addEventListener('click', () => guideModal.classList.remove('hidden'));
btnCloseGuide.addEventListener('click', () => guideModal.classList.add('hidden'));
guideModal.addEventListener('click', (e) => {
  if (e.target === guideModal) guideModal.classList.add('hidden');
});

// --- Helper Pesan Error / Alert ---
function showAlert(message) {
  systemAlert.textContent = message;
  systemAlert.classList.remove('hidden');
}

function hideAlert() {
  systemAlert.classList.add('hidden');
}

/**
 * ============================================================================
 * KALKULASI JARAK EUCLIDEAN & THRESHOLD (Kalibrasi Pengujian Lapangan)
 * ============================================================================
 * Seluruh koordinat landmark MediaPipe (x, y) dinormalisasi pada rentang [0.0..1.0].
 * Jarak Euclidean d = sqrt((x1 - x2)^2 + (y1 - y2)^2) menyatakan jarak relatif
 * terhadap ukuran frame kamera.
 *
 * Panduan Kalibrasi Lapangan:
 * - Jika pengguna duduk lebih jauh dari kamera, jarak antar sendi tampak lebih kecil;
 *   turunkan sedikit threshold (misal dari 0.07 ke 0.055).
 * - Jika pengguna terlalu dekat dengan kamera, naikkan sedikit threshold.
 */
const THRESHOLDS = {
  PINCH_TOUCH: 0.055,       // Ujung jari saling menyentuh (misal ibu jari & telunjuk)
  TWO_HAND_TOUCH: 0.075,    // Titik dua tangan berdekatan / bertemu
  FINGER_SPREAD_V: 0.055,   // Jarak telunjuk & jari tengah pada huruf V
  MOTION_DROP_Y: 0.085,     // Pergeseran vertikal ke bawah (J, Y, atau isyarat turun)
  MOTION_SWEEP_X: 0.08      // Pergeseran horizontal ke samping/depan
};

function getEuclideanDistance(p1, p2) {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.hypot(dx, dy);
}

function isFingerExtendedUp(lm, tipIdx, pipIdx) {
  return lm[tipIdx].y < lm[pipIdx].y - 0.02;
}

function isFingerCurled(lm, tipIdx, pipIdx) {
  return lm[tipIdx].y > lm[pipIdx].y;
}

function isFingerHorizontal(lm, tipIdx, mcpIdx) {
  const dx = Math.abs(lm[tipIdx].x - lm[mcpIdx].x);
  const dy = Math.abs(lm[tipIdx].y - lm[mcpIdx].y);
  return dx > dy * 1.25 && dx > 0.075;
}

function isHandSlanted(lm) {
  const dx = Math.abs(lm[12].x - lm[0].x);
  const dy = Math.abs(lm[12].y - lm[0].y);
  return dx > 0.06 && dy > 0.06 && Math.abs(dx - dy) < 0.13;
}

function isHandVertical(lm) {
  const dx = Math.abs(lm[12].x - lm[0].x);
  const dy = lm[0].y - lm[12].y;
  return dy > 0.14 && dx < 0.085;
}

function isOpenPalm(lm) {
  return (
    isFingerExtendedUp(lm, 8, 6) &&
    isFingerExtendedUp(lm, 12, 10) &&
    isFingerExtendedUp(lm, 16, 14) &&
    isFingerExtendedUp(lm, 20, 18)
  );
}

// --- Manajemen Buffer Lintasan Gerakan ---
function updateTrajectories(lm) {
  const now = Date.now();
  pinkyTrajectory.push({ x: lm[20].x, y: lm[20].y, t: now });
  indexTrajectory.push({ x: lm[8].x, y: lm[8].y, t: now });
  wristTrajectory.push({ x: lm[0].x, y: lm[0].y, t: now });

  const pinchDist = getEuclideanDistance(lm[4], lm[8]);
  pinchHistory.push({ dist: pinchDist, t: now });

  const cutoff = now - 1300;
  pinkyTrajectory = pinkyTrajectory.filter((p) => p.t >= cutoff).slice(-MAX_TRAJECTORY_POINTS);
  indexTrajectory = indexTrajectory.filter((p) => p.t >= cutoff).slice(-MAX_TRAJECTORY_POINTS);
  wristTrajectory = wristTrajectory.filter((p) => p.t >= cutoff).slice(-MAX_TRAJECTORY_POINTS);
  pinchHistory = pinchHistory.filter((p) => p.t >= cutoff).slice(-MAX_TRAJECTORY_POINTS);
}

function clearTrajectories() {
  pinkyTrajectory = [];
  indexTrajectory = [];
  wristTrajectory = [];
  pinchHistory = [];
}

function detectMotionJ() {
  if (pinkyTrajectory.length < 10) return false;
  const start = pinkyTrajectory[0];
  const mid = pinkyTrajectory[Math.floor(pinkyTrajectory.length / 2)];
  const end = pinkyTrajectory[pinkyTrajectory.length - 1];
  return (mid.y - start.y) > THRESHOLDS.MOTION_DROP_Y && Math.abs(end.x - mid.x) > 0.055;
}

function detectMotionZ() {
  if (indexTrajectory.length < 12) return false;
  const p0 = indexTrajectory[0];
  const p1 = indexTrajectory[Math.floor(indexTrajectory.length * 0.33)];
  const p2 = indexTrajectory[Math.floor(indexTrajectory.length * 0.66)];
  const p3 = indexTrajectory[indexTrajectory.length - 1];

  const seg1X = Math.abs(p1.x - p0.x) > 0.065 && Math.abs(p1.y - p0.y) < 0.05;
  const seg2Diag = (p2.y - p1.y) > 0.055 && Math.abs(p2.x - p1.x) > 0.045;
  const seg3X = Math.abs(p3.x - p2.x) > 0.065 && Math.abs(p3.y - p2.y) < 0.05;
  return seg1X && seg2Diag && seg3X;
}

function detectMotionY() {
  if (wristTrajectory.length < 8) return false;
  const start = wristTrajectory[0];
  const end = wristTrajectory[wristTrajectory.length - 1];
  return (end.y - start.y) > THRESHOLDS.MOTION_DROP_Y;
}

function detectMotionR() {
  if (pinchHistory.length < 6) return false;
  const minDist = Math.min(...pinchHistory.map((p) => p.dist));
  const latestDist = pinchHistory[pinchHistory.length - 1].dist;
  return minDist < THRESHOLDS.PINCH_TOUCH && latestDist > 0.085;
}

function detectHorizontalWave() {
  if (wristTrajectory.length < 8) return false;
  const xs = wristTrajectory.map((p) => p.x);
  return (Math.max(...xs) - Math.min(...xs)) > THRESHOLDS.MOTION_SWEEP_X;
}

/**
 * ============================================================================
 * KLASIFIKASI ALFABET BISINDO (A-Z)
 * ============================================================================
 */
function classifyAlphabetGesture(multiHandLandmarks) {
  if (!multiHandLandmarks || multiHandLandmarks.length === 0) {
    clearTrajectories();
    return null;
  }

  // --- 2 Tangan ---
  if (multiHandLandmarks.length >= 2) {
    const hands = [...multiHandLandmarks].sort((a, b) => a[0].x - b[0].x);
    const h1 = hands[0];
    const h2 = hands[1];

    const distThumbs = getEuclideanDistance(h1[4], h2[4]);
    const distIndexes = getEuclideanDistance(h1[8], h2[8]);
    const distWrists = getEuclideanDistance(h1[0], h2[0]);
    const distIndexCross = getEuclideanDistance(h1[6], h2[6]);

    // A: ujung ibu jari & telunjuk saling bertemu di atas membentuk atap segitiga
    if (distIndexes < THRESHOLDS.TWO_HAND_TOUCH && distThumbs < 0.085 && h1[8].y < h1[4].y && distWrists > 0.11) {
      return { text: 'A', appendSpace: false };
    }

    // X: kedua jari telunjuk menyilang di tengah
    if (isFingerExtendedUp(h1, 8, 6) && isFingerExtendedUp(h2, 8, 6) && distIndexCross < 0.055 && distIndexes > 0.035) {
      return { text: 'X', appendSpace: false };
    }

    // T: satu telunjuk tegak ke atas, telunjuk tangan lain mendatar di atas ujungnya
    if (
      (isFingerExtendedUp(h1, 8, 6) && isFingerHorizontal(h2, 8, 5) && getEuclideanDistance(h1[8], h2[6]) < 0.065) ||
      (isFingerExtendedUp(h2, 8, 6) && isFingerHorizontal(h1, 8, 5) && getEuclideanDistance(h2[8], h1[6]) < 0.065)
    ) {
      return { text: 'T', appendSpace: false };
    }

    // H: telunjuk tegak & telunjuk/jari tengah mendatar menyentuh tengah
    if (
      isFingerExtendedUp(h1, 8, 6) &&
      isFingerHorizontal(h2, 8, 5) &&
      isFingerHorizontal(h2, 12, 9) &&
      getEuclideanDistance(h2[8], h1[6]) < 0.075
    ) {
      return { text: 'H', appendSpace: false };
    }

    // F: satu tangan mendatar horizontal, telunjuk tangan lain tegak di bawah menopang
    if (
      isFingerHorizontal(h1, 8, 5) &&
      isFingerExtendedUp(h2, 8, 6) &&
      getEuclideanDistance(h2[8], h1[5]) < 0.075
    ) {
      return { text: 'F', appendSpace: false };
    }

    // M & N: telapak menyentuh 3 jari (M) atau 2 jari (N) tangan lain
    const h2OpenFingers = [
      isFingerExtendedUp(h2, 8, 6),
      isFingerExtendedUp(h2, 12, 10),
      isFingerExtendedUp(h2, 16, 14),
      isFingerExtendedUp(h2, 20, 18)
    ].filter(Boolean).length;
    if (getEuclideanDistance(h1[9], h2[8]) < 0.085 && isFingerExtendedUp(h1, 12, 10)) {
      if (h2OpenFingers === 3) return { text: 'M', appendSpace: false };
      if (h2OpenFingers === 2) return { text: 'N', appendSpace: false };
    }

    // W: kedua tangan terbuka ke atas membentuk puncak W
    if (isOpenPalm(h1) && isOpenPalm(h2) && distThumbs < 0.095) {
      return { text: 'W', appendSpace: false };
    }

    // B: satu tangan tegak vertikal, tangan lainnya menempel miring membentuk sisi atap
    if (
      (isHandVertical(h1) && isHandSlanted(h2) && getEuclideanDistance(h1[12], h2[12]) < 0.09) ||
      (isHandVertical(h2) && isHandSlanted(h1) && getEuclideanDistance(h1[12], h2[12]) < 0.09)
    ) {
      return { text: 'B', appendSpace: false };
    }

    // D & P: satu jari berdiri tegak, tangan lain menyentuh atas & bawah/tengah
    if (isFingerExtendedUp(h1, 8, 6) && getEuclideanDistance(h2[8], h1[8]) < 0.075) {
      if (getEuclideanDistance(h2[4], h1[5]) < 0.075) return { text: 'D', appendSpace: false };
      if (getEuclideanDistance(h2[4], h1[6]) < 0.075) return { text: 'P', appendSpace: false };
    }

    // Q: lingkaran di atas dihubungkan jari menggantung di bawah
    if (getEuclideanDistance(h1[4], h1[8]) < THRESHOLDS.PINCH_TOUCH && getEuclideanDistance(h2[8], h1[4]) < 0.075 && h2[0].y > h1[0].y) {
      return { text: 'Q', appendSpace: false };
    }

    // K: telunjuk ke atas/depan disentuh jari tangan lain membentuk sudut K
    if (isFingerExtendedUp(h2, 8, 6) && getEuclideanDistance(h1[8], h2[6]) < 0.065 && isFingerCurled(h1, 16, 14)) {
      return { text: 'K', appendSpace: false };
    }

    // G: kedua tangan menggenggam & saling mengait di bagian atas
    const h1Fist = isFingerCurled(h1, 8, 6) && isFingerCurled(h1, 12, 10) && isFingerCurled(h1, 16, 14);
    const h2Fist = isFingerCurled(h2, 8, 6) && isFingerCurled(h2, 12, 10) && isFingerCurled(h2, 16, 14);
    if (h1Fist && h2Fist && getEuclideanDistance(h1[6], h2[6]) < 0.08) {
      return { text: 'G', appendSpace: false };
    }

    // S: saling bertemu membentuk lengkungan dengan telunjuk & ibu jari saling mengait
    if (getEuclideanDistance(h1[8], h2[4]) < 0.065 && getEuclideanDistance(h1[4], h2[8]) < 0.08) {
      return { text: 'S', appendSpace: false };
    }
  }

  // --- 1 Tangan ---
  const lm = multiHandLandmarks[0];
  updateTrajectories(lm);

  const indexUp = isFingerExtendedUp(lm, 8, 6);
  const middleUp = isFingerExtendedUp(lm, 12, 10);
  const ringUp = isFingerExtendedUp(lm, 16, 14);
  const pinkyUp = isFingerExtendedUp(lm, 20, 18);

  const indexCurled = isFingerCurled(lm, 8, 6);
  const middleCurled = isFingerCurled(lm, 12, 10);
  const ringCurled = isFingerCurled(lm, 16, 14);
  const pinkyCurled = isFingerCurled(lm, 20, 18);

  const thumbIndexDist = getEuclideanDistance(lm[4], lm[8]);
  const indexMiddleDist = getEuclideanDistance(lm[8], lm[12]);

  if (detectMotionR() && middleCurled && ringCurled) {
    return { text: 'R', appendSpace: false };
  }
  if (pinkyUp && indexCurled && middleCurled && ringCurled) {
    return { text: detectMotionJ() ? 'J' : 'I', appendSpace: false };
  }
  if (indexUp && middleCurled && ringCurled && pinkyCurled && detectMotionZ()) {
    return { text: 'Z', appendSpace: false };
  }
  const thumbHorizontal = Math.abs(lm[4].x - lm[2].x) > 0.07 && Math.abs(lm[4].y - lm[2].y) < 0.05;
  if (indexUp && thumbHorizontal && middleCurled && ringCurled && pinkyCurled) {
    return { text: 'L', appendSpace: false };
  }
  if (thumbIndexDist > 0.05 && thumbIndexDist < 0.13 && middleCurled && ringCurled && detectMotionY()) {
    return { text: 'Y', appendSpace: false };
  }
  if (indexUp && middleUp && ringCurled && pinkyCurled) {
    return { text: indexMiddleDist > THRESHOLDS.FINGER_SPREAD_V ? 'V' : 'U', appendSpace: false };
  }
  if (thumbIndexDist < 0.048 && middleUp && ringUp) {
    return { text: 'O', appendSpace: false };
  }
  if (thumbIndexDist >= 0.055 && thumbIndexDist <= 0.14 && lm[8].y < lm[4].y && Math.abs(lm[8].x - lm[6].x) > 0.03) {
    return { text: 'C', appendSpace: false };
  }
  if (isFingerHorizontal(lm, 8, 5) && isFingerHorizontal(lm, 12, 9) && isFingerHorizontal(lm, 16, 13)) {
    return { text: 'E', appendSpace: false };
  }

  return null;
}

/**
 * ============================================================================
 * KLASIFIKASI KOSAKATA & ISYARAT DASAR BISINDO
 * ============================================================================
 */
function classifyVocabGesture(multiHandLandmarks) {
  if (!multiHandLandmarks || multiHandLandmarks.length === 0) return null;

  const lm = multiHandLandmarks[0];
  updateTrajectories(lm);

  const indexUp = isFingerExtendedUp(lm, 8, 6);
  const middleCurled = isFingerCurled(lm, 12, 10);
  const ringCurled = isFingerCurled(lm, 16, 14);
  const pinkyCurled = isFingerCurled(lm, 20, 18);
  const thumbUp = lm[4].y < lm[2].y - 0.04 && indexCurled && middleCurled;

  // 1. Halo (telapak terbuka melambai horizontal)
  if (isOpenPalm(lm) && detectHorizontalWave()) {
    return { text: 'Halo', appendSpace: true };
  }

  // 2. Tidak / Bukan (telapak terbuka mengarah ke depan & bergerak menyamping)
  if (isOpenPalm(lm) && lm[0].y > 0.45 && detectHorizontalWave()) {
    return { text: 'Tidak', appendSpace: true };
  }

  // 3. Betul / Lagi (ibu jari mengacung tegas)
  if (thumbUp && ringCurled && pinkyCurled) {
    return { text: 'Betul', appendSpace: true };
  }

  // 4. Saya (telunjuk mengarah ke dekat area dada/tengah bawah)
  if (indexUp && middleCurled && ringCurled && pinkyCurled && lm[8].y > 0.55) {
    return { text: 'Saya', appendSpace: true };
  }

  // 5. Apa / Mau (telapak terbuka posisi menengah ke bawah)
  if (isOpenPalm(lm) && lm[9].y > 0.45) {
    return { text: 'Apa', appendSpace: true };
  }

  // 6. Waktu berdasarkan ketinggian relatif tangan (Pagi = atas, Siang = tengah, Malam = bawah)
  if (isOpenPalm(lm) && lm[12].y < 0.25) {
    return { text: 'Pagi', appendSpace: true };
  }
  if (isOpenPalm(lm) && lm[12].y > 0.65) {
    return { text: 'Malam', appendSpace: true };
  }

  // 7. 2 tangan terbuka / berinteraksi -> Bahasa isyarat
  if (multiHandLandmarks.length >= 2 && isOpenPalm(multiHandLandmarks[0]) && isOpenPalm(multiHandLandmarks[1])) {
    return { text: 'Bahasa isyarat', appendSpace: true };
  }

  return null;
}

function classifyGestureByMode(multiHandLandmarks) {
  const mode = detectionModeSelect.value;
  if (mode === 'LETTERS') {
    return classifyAlphabetGesture(multiHandLandmarks);
  }
  if (mode === 'WORDS') {
    return classifyVocabGesture(multiHandLandmarks);
  }
  // Mode BOTH: prioritaskan kosakata dinamis/spesifik bila cocok, lalu alfabet A-Z
  return classifyVocabGesture(multiHandLandmarks) || classifyAlphabetGesture(multiHandLandmarks);
}

/**
 * ============================================================================
 * PEMROSESAN FRAME MEDIAPIPE & PENGUNCIAN GESTUR (1.5 DETIK)
 * ============================================================================
 */
function onResults(results) {
  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
  canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

  const multiHands = results.multiHandLandmarks || [];
  handCountInfo.textContent = `Tangan: ${multiHands.length}`;

  for (const landmarks of multiHands) {
    drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
      color: '#00f5d4',
      lineWidth: 4
    });
    drawLandmarks(canvasCtx, landmarks, {
      color: '#ffbe0b',
      lineWidth: 2,
      radius: 4
    });
  }
  canvasCtx.restore();

  const result = classifyGestureByMode(multiHands);
  handleGestureStabilization(result);
}

function handleGestureStabilization(result) {
  const now = Date.now();

  if (!result || !result.text) {
    currentDetectionEl.textContent = '-';
    lastDetectedLabel = '';
    holdStartTime = 0;
    itemLocked = false;
    updateProgressBar(0);
    return;
  }

  currentDetectionEl.textContent = result.text;

  if (result.text !== lastDetectedLabel) {
    lastDetectedLabel = result.text;
    holdStartTime = now;
    itemLocked = false;
    updateProgressBar(0);
    return;
  }

  const elapsed = now - holdStartTime;
  const progress = Math.min(100, Math.round((elapsed / HOLD_DURATION_MS) * 100));
  updateProgressBar(progress);

  if (elapsed >= HOLD_DURATION_MS && !itemLocked) {
    const suffix = result.appendSpace ? ' ' : '';
    translatedTextEl.value += result.text + suffix;
    itemLocked = true;
    currentDetectionEl.style.color = '#0f766e';
    setTimeout(() => {
      currentDetectionEl.style.color = '#0b5ed7';
    }, 300);
  }
}

function updateProgressBar(percent) {
  holdBarEl.style.width = `${percent}%`;
  holdPercentEl.textContent = `${percent}%`;
}

// --- Inisialisasi MediaPipe Hands ---
const hands = new Hands({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
});

hands.setOptions({
  maxNumHands: 2,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.65
});

hands.onResults(onResults);

// --- Kontrol Hidup/Mati Kamera ---
btnToggleCam.addEventListener('click', async () => {
  if (isCameraRunning) {
    stopCamera();
  } else {
    await startCamera();
  }
});

async function startCamera() {
  hideAlert();
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Browser tidak mendukung akses kamera (getUserMedia).');
    }

    btnToggleCam.disabled = true;
    btnToggleCam.textContent = '⏳ Memuat Sensor...';

    camera = new Camera(videoElement, {
      onFrame: async () => {
        if (videoElement.videoWidth && videoElement.videoHeight) {
          canvasElement.width = videoElement.videoWidth;
          canvasElement.height = videoElement.videoHeight;
        }
        await hands.send({ image: videoElement });
      },
      width: 640,
      height: 480
    });

    await camera.start();
    isCameraRunning = true;
    cameraPlaceholder.classList.add('hidden');
    btnToggleCam.disabled = false;
    btnToggleCam.textContent = '⏹️ Hentikan Kamera';
    btnToggleCam.classList.replace('btn-primary', 'btn-danger-outline');
    statusDot.classList.replace('offline', 'online');
    statusText.textContent = 'Sensor BISINDO Aktif';
  } catch (err) {
    btnToggleCam.disabled = false;
    btnToggleCam.textContent = '📷 Mulai Kamera';
    showAlert(
      `Tidak dapat mengakses kamera: ${err.message}. Periksa izin kamera browser dan pastikan aplikasi diakses melalui localhost atau HTTPS.`
    );
  }
}

function stopCamera() {
  if (camera) {
    camera.stop();
  }
  isCameraRunning = false;
  cameraPlaceholder.classList.remove('hidden');
  btnToggleCam.textContent = '📷 Mulai Kamera';
  btnToggleCam.classList.replace('btn-danger-outline', 'btn-primary');
  statusDot.classList.replace('online', 'offline');
  statusText.textContent = 'Kamera Dijeda';
  handCountInfo.textContent = 'Tangan: 0';
  handleGestureStabilization(null);
}

/**
 * ============================================================================
 * EDITING TEKS, TEXT-TO-SPEECH (TTS), & SPEECH-TO-TEXT (STT MEDIS)
 * ============================================================================
 */
btnSpace.addEventListener('click', () => {
  translatedTextEl.value += ' ';
  translatedTextEl.focus();
});

btnBackspace.addEventListener('click', () => {
  translatedTextEl.value = translatedTextEl.value.slice(0, -1);
  translatedTextEl.focus();
});

btnClear.addEventListener('click', () => {
  translatedTextEl.value = '';
  translatedTextEl.focus();
});

function speakIndonesian(text) {
  hideAlert();
  const cleanText = text.trim();
  if (!cleanText) {
    showAlert('Teks masih kosong. Peragakan isyarat, ketik pesan, atau pilih frasa cepat medis.');
    return;
  }

  if (!('speechSynthesis' in window)) {
    showAlert('Browser ini tidak mendukung fitur Text-to-Speech (pembacaan suara).');
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = 'id-ID';
  utterance.rate = 0.95;
  utterance.pitch = 1.0;

  const voices = window.speechSynthesis.getVoices();
  const idVoice = voices.find((v) => v.lang.toLowerCase().includes('id'));
  if (idVoice) utterance.voice = idVoice;

  window.speechSynthesis.speak(utterance);
}

btnSpeak.addEventListener('click', () => {
  speakIndonesian(translatedTextEl.value);
});

phraseButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const phrase = btn.getAttribute('data-phrase');
    translatedTextEl.value = phrase;
    speakIndonesian(phrase);
  });
});

// Speech-to-Text untuk Balasan Tenaga Medis
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isRecordingMedic = false;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = 'id-ID';
  recognition.continuous = false;
  recognition.interimResults = true;

  recognition.onstart = () => {
    isRecordingMedic = true;
    btnMic.classList.add('recording');
    btnMic.textContent = '🛑 Mendengarkan... (Klik Stop)';
    medicTranscriptEl.textContent = 'Mendengarkan ucapan tenaga medis...';
  };

  recognition.onresult = (event) => {
    let transcript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    medicTranscriptEl.textContent = transcript;
  };

  recognition.onerror = (event) => {
    showAlert(`Kendala mikrofon Speech-to-Text: ${event.error}. Pastikan izin mikrofon diaktifkan.`);
  };

  recognition.onend = () => {
    isRecordingMedic = false;
    btnMic.classList.remove('recording');
    btnMic.textContent = '🎙️ Mulai Bicara (Tenaga Medis)';
  };
}

btnMic.addEventListener('click', () => {
  hideAlert();
  if (!recognition) {
    showAlert(
      'Browser ini belum mendukung Speech-to-Text (Web Speech API). Disarankan menggunakan Google Chrome atau Microsoft Edge.'
    );
    return;
  }

  if (isRecordingMedic) {
    recognition.stop();
  } else {
    recognition.start();
  }
});
