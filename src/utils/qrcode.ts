import sharp from 'sharp';
import { createCanvas, loadImage } from 'canvas';
import QRCode from 'qrcode';

export async function generateQRCode(content: string): Promise<Buffer> {
  return QRCode.toBuffer(content);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export async function generateQRListImage(
  items: {
    content: string;
    caption: string;
    subtext: string;
  }[],
) {
  const scale = 1.3;
  const width = 400 * scale;
  const height = 280 * scale;
  const spacing = 10 * scale;
  const qrSize = 180 * scale;
  const cornerRadius = 16;
  const captionFontSize = 14 * scale;
  const subTextFontSize = 14 * scale;

  const cards = [];

  for (const item of items) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // Vẽ card nền bo góc
    drawRoundedRect(
      ctx as unknown as CanvasRenderingContext2D,
      0,
      0,
      width,
      height,
      cornerRadius,
    );
    ctx.fillStyle = '#f4f1e7';
    ctx.fill();

    // Vẽ viền bo tròn
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#cccccc';
    ctx.stroke();

    // Caption
    ctx.fillStyle = '#333';
    ctx.font = `bold ${captionFontSize}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText(item.caption, width / 2, 40);

    // Subtext (nếu có)
    if (item.subtext) {
      ctx.font = `${subTextFontSize}px Arial`;
      ctx.fillStyle = '#555';
      ctx.fillText(item.subtext, width / 2, height - 40);
    }

    // Load QR image
    const qrBuffer = await sharp(await QRCode.toBuffer(item.content))
      .resize(qrSize, qrSize, {
        fit: 'contain',
        background: { r: 255, g: 255, b: 255 },
      })
      .toBuffer();
    const qrImage = await loadImage(qrBuffer);

    const qrX = (width - qrSize) / 2;
    const qrY = height / 2 - qrSize / 2;
    ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);

    cards.push(canvas.toBuffer());
  }

  // Tính tổng chiều cao ảnh cuối
  const totalHeight = items.length * height + (items.length - 1) * spacing;

  const finalImage = sharp({
    create: {
      width,
      height: totalHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  });

  const composites = cards.map((buffer, i) => ({
    input: buffer,
    top: i * (height + spacing),
    left: 0,
  }));

  return await finalImage.composite(composites).png().toBuffer();
}
