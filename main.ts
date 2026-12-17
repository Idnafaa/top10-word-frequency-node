// Top-10 word frequency, built for speed on megabyte texts.
//
// The whole input is read as raw bytes. Words are runs of a-z; every
// other byte is a separator. Counting happens in a hand-rolled
// open-addressing table over typed arrays, so a repeated word costs a
// hash and a probe instead of a fresh string and a Map entry:
//
//   - words of up to six letters pack exactly into 30 bits (five bits
//     per letter), so their key is the word itself and a probe hit
//     needs no byte comparison at all;
//   - longer words carry two independent 32-bit hashes plus their
//     length and packed prefix, which together identify the word;
//     the first occurrence's offset is kept so the winning words can
//     be read back out of the input buffer at the end.
//
// Only the ten best entries are ever materialised as strings, ranked
// by count descending and then by byte order ascending.
//
// One exception: when the words themselves are very long, scanning
// byte by byte in JavaScript loses to the engine's own text machinery,
// so a quick sample of the input picks between the byte table above
// and a regex-plus-Map count for long-word texts.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

function readInput() {
  try {
    for (const name of readdirSync('/input')) {
      if (name.endsWith('.in')) return { data: readFileSync('/input/' + name), id: name.slice(0, -3) };
    }
  } catch { /* no /input here: fall through to stdin */ }
  return { data: readFileSync(0), id: null };
}

function countWords(buf) {
  const n = buf.length;
  let capacity = 1024;
  while (capacity * 8 < n) capacity <<= 1;
  let mask = capacity - 1;
  let keys = new Uint32Array(capacity);
  let keys2 = new Uint32Array(capacity);
  let offsets = new Int32Array(capacity);
  let lengths = new Int32Array(capacity);
  let counts = new Int32Array(capacity);
  let occupied = [];

  const grow = () => {
    const oldKeys = keys, oldKeys2 = keys2, oldOffsets = offsets;
    const oldLengths = lengths, oldCounts = counts;
    capacity <<= 1;
    mask = capacity - 1;
    keys = new Uint32Array(capacity);
    keys2 = new Uint32Array(capacity);
    offsets = new Int32Array(capacity);
    lengths = new Int32Array(capacity);
    counts = new Int32Array(capacity);
    occupied = [];
    for (let j = 0; j < oldKeys.length; j++) {
      const key = oldKeys[j];
      if (key === 0) continue;
      let slot = slotFor(key, mask);
      while (keys[slot] !== 0) slot = (slot + 1) & mask;
      keys[slot] = key;
      keys2[slot] = oldKeys2[j];
      offsets[slot] = oldOffsets[j];
      lengths[slot] = oldLengths[j];
      counts[slot] = oldCounts[j];
      occupied.push(slot);
    }
  };

  let i = 0;
  while (i < n) {
    let byte = buf[i];
    if (byte < 97 || byte > 122) { i++; continue; }
    const start = i;
    let hashA = 0;
    let hashB = 5381;
    let packed = 0;
    let length = 0;
    do {
      hashA = (Math.imul(hashA, 37) + byte) | 0;
      hashB = (Math.imul(hashB, 131) ^ byte) | 0;
      if (length < 6) packed |= (byte - 96) << (length * 5);
      length++;
      i++;
      byte = i < n ? buf[i] : 0;
    } while (byte >= 97 && byte <= 122);

    let key, key2 = 0;
    if (length <= 6) {
      key = (0x80000000 | packed) >>> 0;
    } else {
      hashA ^= hashA >>> 15;
      hashA = Math.imul(hashA, 2654435761);
      hashA ^= hashA >>> 13;
      key = (hashA & 0x7fffffff) || 1;
      key2 = (hashB ^ packed) >>> 0;
    }

    let slot = slotFor(key, mask);
    for (;;) {
      const existing = keys[slot];
      if (existing === 0) {
        keys[slot] = key;
        keys2[slot] = key2;
        offsets[slot] = start;
        lengths[slot] = length;
        counts[slot] = 1;
        occupied.push(slot);
        if (occupied.length * 10 > capacity * 7) grow();
        break;
      }
      if (existing === key && lengths[slot] === length && keys2[slot] === key2) {
        counts[slot]++;
        break;
      }
      slot = (slot + 1) & mask;
    }
  }
  return { offsets, lengths, counts, occupied };
}

function slotFor(key, mask) {
  return (Math.imul(key ^ (key >>> 16), 2246822519) >>> 0) & mask;
}

// Byte-order comparison of two words still living in the input buffer.
function compareWords(buf, aStart, aLength, bStart, bLength) {
  const shared = aLength < bLength ? aLength : bLength;
  for (let k = 0; k < shared; k++) {
    const diff = buf[aStart + k] - buf[bStart + k];
    if (diff !== 0) return diff;
  }
  return aLength - bLength;
}

function topTen(buf, table) {
  const { offsets, lengths, counts, occupied } = table;
  const best = []; // [offset, length, count], kept best-first
  for (const slot of occupied) {
    const count = counts[slot];
    const start = offsets[slot];
    const length = lengths[slot];
    if (best.length === 10) {
      const last = best[9];
      if (count < last[2]) continue;
      if (count === last[2] && compareWords(buf, start, length, last[0], last[1]) >= 0) continue;
      best.pop();
    }
    let pos = best.length;
    while (pos > 0) {
      const above = best[pos - 1];
      if (above[2] > count) break;
      if (above[2] === count && compareWords(buf, above[0], above[1], start, length) < 0) break;
      pos--;
    }
    best.splice(pos, 0, [start, length, count]);
  }
  return best
    .map(([start, length, count]) => buf.toString('latin1', start, start + length) + ' ' + count)
    .join('\n');
}

// Average word length over the first slice of the input; long-word
// texts are the one shape where counting strings beats counting bytes.
function averageWordLength(buf) {
  const sample = Math.min(buf.length, 16384);
  let letters = 0, words = 0, inside = false;
  for (let i = 0; i < sample; i++) {
    const byte = buf[i];
    if (byte >= 97 && byte <= 122) {
      letters++;
      if (!inside) { words++; inside = true; }
    } else {
      inside = false;
    }
  }
  return words === 0 ? 0 : letters / words;
}

function countLongWords(buf) {
  const counts = new Map();
  for (const word of buf.toString('latin1').match(/[a-z]+/g) || []) {
    counts.set(word, (counts.get(word) || 0) + 1);
  }
  const best = [];
  for (const [word, count] of counts) {
    if (best.length === 10) {
      const last = best[9];
      if (count < last[1] || (count === last[1] && word > last[0])) continue;
      best.pop();
    }
    let pos = best.length;
    while (pos > 0) {
      const above = best[pos - 1];
      if (above[1] > count || (above[1] === count && above[0] < word)) break;
      pos--;
    }
    best.splice(pos, 0, [word, count]);
  }
  return best.map(([word, count]) => word + ' ' + count).join('\n');
}

const { data, id } = readInput();
const answer = averageWordLength(data) > 16
  ? countLongWords(data)
  : topTen(data, countWords(data));
const text = answer === '' ? '' : answer + '\n';
if (id === null) process.stdout.write(text);
else writeFileSync('/output/' + id + '.out', text);
