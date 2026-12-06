import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { processOrderSubmission } from './src/server/whatsappOrderService.ts';
import { ALLOWED_SCREENSHOT_MIME_TYPES, MAX_SCREENSHOT_BYTES } from './src/shared/validation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_SCREENSHOT_BYTES,
    files: 1,
    fields: 5,
    fieldSize: 64 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (
      ALLOWED_SCREENSHOT_MIME_TYPES.includes(
        file.mimetype as (typeof ALLOWED_SCREENSHOT_MIME_TYPES)[number]
      )
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WebP payment screenshots are allowed.'));
    }
  },
});

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  app.post('/api/orders', (req: Request, res: Response) => {
    upload.single('screenshot')(req, res, async (uploadErr: unknown) => {
      res.setHeader('Cache-Control', 'no-store');

      if (uploadErr) {
        const message =
          uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE'
            ? 'Payment screenshot must be 5 MB or smaller.'
            : uploadErr instanceof Error
              ? uploadErr.message
              : 'Unable to read payment screenshot upload.';
        res.status(400).json({ accepted: false, error: message });
        return;
      }

      const rawOrderJson = typeof req.body?.orderData === 'string' ? req.body.orderData : '';
      const file = req.file;

      const result = await processOrderSubmission(
        rawOrderJson,
        file
          ? {
              buffer: file.buffer,
              mimeType: file.mimetype,
              originalName: file.originalname,
              size: file.size,
            }
          : null
      );

      res.status(result.status).json(result.body);
    });
  });

  // Error handler for unexpected Express errors
  app.use((_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({ accepted: false, error: 'Internal server error.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Laddoo by Urmi server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
