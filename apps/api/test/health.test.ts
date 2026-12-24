import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { testApp } from './helpers.js';

describe('US-SETUP-01 — GET /api/v1/health', () => {
  it('TC-SETUP-01-01 (AC01): trả 200 và trạng thái ok', async () => {
    const res = await request(testApp()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', service: 'trekmate-api' });
    expect(typeof res.body.time).toBe('string');
  });

  it('TC-SETUP-01-02: mọi response có X-Request-Id, giữ id hợp lệ client gửi', async () => {
    const res = await request(testApp()).get('/api/v1/health').set('X-Request-Id', 'abc12345-test');
    expect(res.headers['x-request-id']).toBe('abc12345-test');

    const res2 = await request(testApp()).get('/api/v1/health').set('X-Request-Id', 'bad id!');
    expect(res2.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('TC-SETUP-01-16: API không cho lưu cache, cả khi trả lỗi', async () => {
    for (const path of ['/api/v1/health', '/api/v1/me', '/api/v1/khong-co']) {
      const res = await request(testApp()).get(path);
      expect(res.headers['cache-control'], path).toBe('no-store');
    }
  });

  it('TC-SETUP-01-03: CORS chỉ cho WEB_ORIGIN', async () => {
    const res = await request(testApp())
      .get('/api/v1/health')
      .set('Origin', 'http://localhost:5173');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});
