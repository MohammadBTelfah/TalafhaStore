const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('./cloudinary');

const hasCloudinary = () =>
  !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

// Detect the real image type from the file bytes (don't trust the client's mimetype)
function detectExt(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return 'webp';
  if (buf.slice(0, 4).toString() === 'GIF8') return 'gif';
  return null;
}

// Uploads to Cloudinary when configured, otherwise saves to ./uploads (local dev).
// Resolves to { secure_url } in both cases.
async function uploadImage(buffer, folder) {
  const ext = detectExt(buffer);
  if (!ext) throw Object.assign(new Error('Only JPG, PNG, WEBP or GIF images are allowed'), { status: 400 });

  if (hasCloudinary()) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder }, (err, result) => (err ? reject(err) : resolve(result)));
      stream.end(buffer);
    });
  }

  const dir = path.join(process.cwd(), 'uploads');
  fs.mkdirSync(dir, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
  await fs.promises.writeFile(path.join(dir, name), buffer);
  const base = (process.env.BACKEND_BASE_URL || 'http://localhost:5002').replace(/\/+$/, '');
  return { secure_url: `${base}/uploads/${name}` };
}

module.exports = uploadImage;
