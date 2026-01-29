// import sharp from 'sharp';
// import { createCanvas, loadImage } from 'canvas';
// import QRCode from 'qrcode';

// export async function generateQRCode(content: string): Promise<Buffer> {
//   return QRCode.toBuffer(content);
// }

// function drawRoundedRect(
//   ctx: CanvasRenderingContext2D,
//   x: number,
//   y: number,
//   width: number,
//   height: number,
//   radius: number,
// ) {
//   ctx.beginPath();
//   ctx.moveTo(x + radius, y);
//   ctx.lineTo(x + width - radius, y);
//   ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
//   ctx.lineTo(x + width, y + height - radius);
//   ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
//   ctx.lineTo(x + radius, y + height);
//   ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
//   ctx.lineTo(x, y + radius);
//   ctx.quadraticCurveTo(x, y, x + radius, y);
//   ctx.closePath();
// }

// export async function generateQRListImage(
//   items: {
//     content: string;
//     caption: string;
//     subtext: string;
//   }[],
// ) {
//   const scale = 1.3;
//   const width = 400 * scale;
//   const height = 280 * scale;
//   const spacing = 10 * scale;
//   const qrSize = 180 * scale;
//   const cornerRadius = 16;
//   const captionFontSize = 14 * scale;
//   const subTextFontSize = 14 * scale;

//   const cards = [];

//   for (const item of items) {
//     const canvas = createCanvas(width, height);
//     const ctx = canvas.getContext('2d');

//     // Vẽ card nền bo góc
//     drawRoundedRect(
//       ctx as unknown as CanvasRenderingContext2D,
//       0,
//       0,
//       width,
//       height,
//       cornerRadius,
//     );
//     ctx.fillStyle = '#f4f1e7';
//     ctx.fill();

//     // Vẽ viền bo tròn
//     ctx.lineWidth = 1;
//     ctx.strokeStyle = '#cccccc';
//     ctx.stroke();

//     // Caption
//     ctx.fillStyle = '#333';
//     ctx.font = `bold ${captionFontSize}px Arial`;
//     ctx.textAlign = 'center';
//     ctx.fillText(item.caption, width / 2, 40);

//     // Subtext (nếu có)
//     if (item.subtext) {
//       ctx.font = `${subTextFontSize}px Arial`;
//       ctx.fillStyle = '#555';
//       ctx.fillText(item.subtext, width / 2, height - 40);
//     }

//     // Load QR image
//     const qrBuffer = await sharp(await QRCode.toBuffer(item.content))
//       .resize(qrSize, qrSize, {
//         fit: 'contain',
//         background: { r: 255, g: 255, b: 255 },
//       })
//       .toBuffer();
//     const qrImage = await loadImage(qrBuffer);

//     const qrX = (width - qrSize) / 2;
//     const qrY = height / 2 - qrSize / 2;
//     ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);

//     cards.push(canvas.toBuffer());
//   }

//   // Tính tổng chiều cao ảnh cuối
//   const totalHeight = items.length * height + (items.length - 1) * spacing;

//   const finalImage = sharp({
//     create: {
//       width,
//       height: totalHeight,
//       channels: 4,
//       background: { r: 0, g: 0, b: 0, alpha: 0 },
//     },
//   });

//   const composites = cards.map((buffer, i) => ({
//     input: buffer,
//     top: i * (height + spacing),
//     left: 0,
//   }));

//   return await finalImage.composite(composites).png().toBuffer();
// }

import * as sharp from 'sharp';
import * as QRCode from 'qrcode';

type QRItem = {
  content: string;
  caption: string;
  subtext?: string;
};

export async function generateQRCode(content: string): Promise<Buffer> {
  return QRCode.toBuffer(content, {
    width: 512,
    margin: 1,
  });
}

export async function generateQRListImage(items: QRItem[]) {
  const scale = 1.3;
  const width = Math.round(400 * scale);
  const height = Math.round(280 * scale);
  const spacing = Math.round(10 * scale);
  const qrSize = Math.round(180 * scale);

  const cards: Buffer[] = [];

  for (const item of items) {
    // QR
    const qrBuffer = await QRCode.toBuffer(item.content, {
      width: qrSize,
      margin: 1,
    });

    // SVG card
    const svg = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect
          x="0"
          y="0"
          rx="16"
          ry="16"
          width="${width}"
          height="${height}"
          fill="#f4f1e7"
          stroke="#cccccc"
        />

        <text
          x="50%"
          y="40"
          text-anchor="middle"
          font-size="${14 * scale}"
          font-weight="bold"
          fill="#333"
          font-family="Arial, Helvetica, sans-serif"
        >
          ${escapeXml(item.caption)}
        </text>

        ${
          item.subtext
            ? `
        <text
          x="50%"
          y="${height - 30}"
          text-anchor="middle"
          font-size="${14 * scale}"
          fill="#555"
          font-family="Arial, Helvetica, sans-serif"
        >
          ${escapeXml(item.subtext)}
        </text>`
            : ''
        }
      </svg>
    `;

    const card = await sharp({
      create: {
        width,
        height,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([
        { input: Buffer.from(svg), top: 0, left: 0 },
        {
          input: qrBuffer,
          top: Math.round(height / 2 - qrSize / 2),
          left: Math.round(width / 2 - qrSize / 2),
        },
      ])
      .png()
      .toBuffer();

    cards.push(card);
  }

  // Merge list
  const totalHeight = items.length * height + (items.length - 1) * spacing;

  return sharp({
    create: {
      width,
      height: totalHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(
      cards.map((buffer, i) => ({
        input: buffer,
        top: i * (height + spacing),
        left: 0,
      })),
    )
    .png()
    .toBuffer();
}

function escapeXml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
