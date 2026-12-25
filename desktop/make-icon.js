// Draws icon.png and icon.ico (256 px) from the app icon. Run after assets/icon.png changes: npx electron make-icon.js
const { app, nativeImage } = require('electron');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');

const png = nativeImage.createFromPath(join(__dirname, '../assets/icon.png')).resize({ width: 256, height: 256, quality: 'best' }).toPNG();
const head = Buffer.alloc(22); // an ICO file: a 6-byte header, one 16-byte entry (width and height 0 mean 256), then the PNG as it is
head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); // an icon, one picture
head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); // one plane, 32 bits
head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18); // its size, where it starts
writeFileSync(join(__dirname, 'icon.png'), png);
writeFileSync(join(__dirname, 'icon.ico'), Buffer.concat([head, png]));
app.exit();
