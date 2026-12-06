import { processOrderSubmission } from '../src/server/whatsappOrderService.ts';

/**
 * Lightweight Vercel Serverless Function for POST /api/orders.
 * Processes customer order + payment screenshot strictly in memory,
 * submits media & readable summary via Meta WhatsApp Cloud API,
 * and discards all temporary data immediately.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return Response.json(
        { accepted: false, error: 'Expected multipart/form-data order submission.' },
        { status: 400 }
      );
    }

    const formData = await request.formData();
    const orderDataField = formData.get('orderData');
    const screenshotField = formData.get('screenshot');

    if (typeof orderDataField !== 'string' || !orderDataField.trim()) {
      return Response.json(
        { accepted: false, error: 'Missing order data.' },
        { status: 400 }
      );
    }

    if (!(screenshotField instanceof File)) {
      return Response.json(
        { accepted: false, error: 'Payment screenshot file is required.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await screenshotField.arrayBuffer();
    const screenshotBuffer = Buffer.from(arrayBuffer);

    const result = await processOrderSubmission(orderDataField, {
      buffer: screenshotBuffer,
      mimeType: screenshotField.type,
      originalName: screenshotField.name,
      size: screenshotField.size,
    });

    return Response.json(result.body, {
      status: result.status,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return Response.json(
      { accepted: false, error: 'Unable to process order submission.' },
      { status: 500 }
    );
  }
}
