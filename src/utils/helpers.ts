import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
} from '@/common/constants/pagination.constant';
import { randomBytes } from 'crypto';
import { Request } from 'express';

export const convertDateToTimestamp = (date: string | Date) => {
  const MILISECONDS_PER_SECOND: number = 1000;
  return new Date(date).getTime() / MILISECONDS_PER_SECOND;
};
export const calculatePagination = (page: number, pageSize: number) => {
  const skip = (Number(page) - 1) * Number(pageSize);
  const limit = Number(pageSize);
  return {
    skip: skip || DEFAULT_PAGE,
    limit: limit || DEFAULT_PAGE_SIZE,
  };
};

export const renderTemplate = (
  html: string,
  variables: Record<string, string>,
): string => {
  return html.replace(/{{(.*?)}}/g, (_, key) => {
    const value = variables[key.trim()];
    return value !== undefined && value !== null ? value : '';
  });
};

export const isNotLocal: boolean = [
  'production',
  'development',
  'sandbox',
].includes(process.env.NODE_ENV);

export function getDomainFromHeaders(rawHeaders: any): string | null {
  // lấy danh sách host (có thể là "a.com, b.com" trong một số proxy)
  const xfHost = String(rawHeaders['x-forwarded-host'] ?? '')
    .split(',')[0]
    .trim();
  const host =
    xfHost ||
    String(rawHeaders['host'] ?? '')
      .split(',')[0]
      .trim();
  if (!host) return null;

  const cleaned = host
    .toLowerCase()
    .replace(/:\d+$/, '')
    .replace(/^www\./, '');
  return cleaned || null;
}

function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .toUpperCase();
}

export function generateCode(name: string, randomLength = 12): string {
  const prefix = normalizeName(name) || 'UNKNOWN';

  const random = randomBytes(Math.ceil(randomLength / 2))
    .toString('hex')
    .slice(0, randomLength)
    .toUpperCase();

  return `${prefix}${random}`;
}

export function getClientIp(req: Request): string {
  try {
    // Header check
    let ip =
      (req?.headers && typeof req.headers['x-forwarded-for'] === 'string'
        ? (req.headers['x-forwarded-for'] as string).split(',')[0]?.trim()
        : undefined) ||
      (req?.headers && typeof req.headers['x-real-ip'] === 'string'
        ? (req.headers['x-real-ip'] as string)
        : undefined) ||
      (req?.headers && typeof req.headers['x-client-ip'] === 'string'
        ? (req.headers['x-client-ip'] as string)
        : undefined) ||
      req.ip;

    // Fallback connection/socket
    if (!ip) {
      const connection = (req as any).connection;
      const socket = (req as any).socket;
      ip =
        (connection && connection.remoteAddress) ||
        (socket && socket.remoteAddress) ||
        '127.0.0.1';
    }

    // Normalize IPv4-mapped IPv6
    if (ip && ip.startsWith('::ffff:')) ip = ip.substring(7);
    if (ip === '::1') ip = '127.0.0.1';

    return ip as string;
  } catch (err) {
    console.warn('Failed to get client IP, defaulting to 127.0.0.1', err);
    return '127.0.0.1';
  }
}
