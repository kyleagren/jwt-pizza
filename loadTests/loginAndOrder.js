import { sleep, check, fail } from 'k6';
import http from 'k6/http';
import jsonpath from 'https://jslib.k6.io/jsonpath/1.0.2/index.js';

export const options = {
  cloud: {
    distribution: {
      'amazon:us:ashburn': { loadZone: 'amazon:us:ashburn', percent: 100 },
    },
    apm: [],
  },
  thresholds: {},
  scenarios: {
    Scenario_1: {
      executor: 'ramping-vus',
      gracefulStop: '30s',
      stages: [
        { target: 5, duration: '30s' },
        { target: 15, duration: '1m' },
        { target: 10, duration: '30s' },
        { target: 0, duration: '30s' },
      ],
      gracefulRampDown: '30s',
      exec: 'scenario_1',
    },
  },
};

export function scenario_1() {
  let response;

  const vars = {};

  // Log in
  response = http.put(
    'https://pizza-service.kyleagren.com/api/auth',
    '{"email":"d@jwt.com","password":"diner"}',
    {
      headers: {
        accept: '*/*',
        'accept-encoding': 'gzip, deflate, br, zstd',
        'accept-language': 'en-US,en;q=0.9',
        'content-type': 'application/json',
        dnt: '1',
        origin: 'https://pizza.kyleagren.com',
        priority: 'u=1, i',
        'sec-ch-ua':
          '"Chromium";v="158", "Not.A/Brand";v="24", "Google Chrome";v="158"',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-platform': '"Windows"',
        'sec-fetch-dest': 'empty',
        'sec-fetch-mode': 'cors',
        'sec-fetch-site': 'same-site',
      },
    },
  );
  if (
    !check(response, {
      'status equals 200': (response) => response.status.toString() === '200',
    })
  ) {
    console.log(response.body);
    fail('Login was *not* 200');
  }

  vars['token'] = jsonpath.query(response.json(), '$.token')[0];

  sleep(28.4);

  // Get Menu
  response = http.get('https://pizza-service.kyleagren.com/api/order/menu', {
    headers: {
      accept: '*/*',
      'accept-encoding': 'gzip, deflate, br, zstd',
      'accept-language': 'en-US,en;q=0.9',
      authorization: `Bearer ${vars['token']}`,
      'content-type': 'application/json',
      dnt: '1',
      origin: 'https://pizza.kyleagren.com',
      priority: 'u=1, i',
      'sec-ch-ua':
        '"Chromium";v="158", "Not.A/Brand";v="24", "Google Chrome";v="158"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      'sec-fetch-dest': 'empty',
      'sec-fetch-mode': 'cors',
      'sec-fetch-site': 'same-site',
    },
  });

  // Get Franchise
  response = http.get(
    'https://pizza-service.kyleagren.com/api/franchise?page=0&limit=20&name=*',
    {
      headers: {
        accept: '*/*',
        'accept-encoding': 'gzip, deflate, br, zstd',
        'accept-language': 'en-US,en;q=0.9',
        authorization: `Bearer ${vars['token']}`,
        'content-type': 'application/json',
        dnt: '1',
        origin: 'https://pizza.kyleagren.com',
        priority: 'u=1, i',
        'sec-ch-ua':
          '"Chromium";v="158", "Not.A/Brand";v="24", "Google Chrome";v="158"',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-platform': '"Windows"',
        'sec-fetch-dest': 'empty',
        'sec-fetch-mode': 'cors',
        'sec-fetch-site': 'same-site',
      },
    },
  );
  sleep(11.2);

  // Get token
  response = http.get('https://pizza-service.kyleagren.com/api/user/me', {
    headers: {
      accept: '*/*',
      'accept-encoding': 'gzip, deflate, br, zstd',
      'accept-language': 'en-US,en;q=0.9',
      authorization: `Bearer ${vars['token']}`,
      'content-type': 'application/json',
      dnt: '1',
      origin: 'https://pizza.kyleagren.com',
      priority: 'u=1, i',
      'sec-ch-ua':
        '"Chromium";v="158", "Not.A/Brand";v="24", "Google Chrome";v="158"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      'sec-fetch-dest': 'empty',
      'sec-fetch-mode': 'cors',
      'sec-fetch-site': 'same-site',
    },
  });
  sleep(5.6);

  // Buy pizza
  response = http.post(
    'https://pizza-service.kyleagren.com/api/order',
    '{"items":[{"menuId":1,"description":"Veggie","price":0.0038}],"storeId":"1","franchiseId":1}',
    {
      headers: {
        accept: '*/*',
        'accept-encoding': 'gzip, deflate, br, zstd',
        'accept-language': 'en-US,en;q=0.9',
        authorization: `Bearer ${vars['token']}`,
        'content-type': 'application/json',
        dnt: '1',
        origin: 'https://pizza.kyleagren.com',
        priority: 'u=1, i',
        'sec-ch-ua':
          '"Chromium";v="158", "Not.A/Brand";v="24", "Google Chrome";v="158"',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-platform': '"Windows"',
        'sec-fetch-dest': 'empty',
        'sec-fetch-mode': 'cors',
        'sec-fetch-site': 'same-site',
      },
    },
  );
  sleep(3.1);

  // Verify pizza
  response = http.post(
    'https://pizza-factory.cs329.click/api/order/verify',
    '{"jwt":"eyJpYXQiOjE3OTU4ODcwOTEsImV4cCI6MTc5NTk3MzQ5MSwiaXNzIjoiY3MzMjkuY2xpY2siLCJhbGciOiJSUzI1NiIsImtpZCI6Ik9TcF94VzhlM3kwNk1KS3ZIeW9sRFZMaXZXX2hnTWxhcFZSUVFQVndiY0UifQ.eyJ2ZW5kb3IiOnsiaWQiOiJrYWdyZW4xMSIsIm5hbWUiOiJLeWxlIEFncmVuIn0sImRpbmVyIjp7ImlkIjoyLCJuYW1lIjoicGl6emEgZGluZXIiLCJlbWFpbCI6ImRAand0LmNvbSJ9LCJvcmRlciI6eyJpdGVtcyI6W3sibWVudUlkIjoxLCJkZXNjcmlwdGlvbiI6IlZlZ2dpZSIsInByaWNlIjowLjAwMzh9XSwic3RvcmVJZCI6IjEiLCJmcmFuY2hpc2VJZCI6MSwiaWQiOjM0fX0.O5RXMe7FWA9zvGBIOj9r9_eLJ8Gm7YhfeZOZZeMjaNsbg2gM4x-DYCcpic9BSQaS-JSnP2QBwvi62O3-oz9dEfTZ1dbFmVJxofKroD2VDqmTfqENh7p6NmDe2lMU9c2PPhWXX1WKxhxpPVBOnmyoOj7dBhhe2bj5d19Znz54QP57IQKr1nosfAsibGVsw1TVMeucLtz7LrSWUYeD1GVnOR_Y7B-TMZvcYKpwEtlSQ1vKBOZIFYSmKt3s3BgjKjIaTiTKstYDLUjKo7866hayd9an5ddn7TxMCyUJKxf26W64DsxhGC0oRHk0EDWCvCs8Hr-N_hJOjNgGyXoofU4Iu8eppPk3bSkKUmcqFxWNHuata6GVA8kLihcCFZUfnJjfmXWZpuJ_DUN_orePW00P9cQPJZQRGpacDSUbRYnYMsb_YpNfaoYk7yoFKC0-EmvbcKeN5_2UrVJcqs3xg1zJsOpVcXL2vn3fuCQNsLRXdqGIWF2kMjpn9fyehhQye2vnMMcULPmWojIsLPlI7U-rqrDOj4HcvOuQTk5pxOYRLLekcWWCZV55ln7GxHU79fpSiPgpFzqprBw8w3Hxxuwzhtwd00gOLyYN0YGRAxQDn9XOPjayCibQwYJCOIBjK1gTswuM83g9Tzd89MvFRRm32WRawbm58b3SfHVYWCmny_w"}',
    {
      headers: {
        accept: '*/*',
        'accept-encoding': 'gzip, deflate, br, zstd',
        'accept-language': 'en-US,en;q=0.9',
        authorization: `Bearer ${vars['token']}`,
        'content-type': 'application/json',
        dnt: '1',
        origin: 'https://pizza.kyleagren.com',
        priority: 'u=1, i',
        'sec-ch-ua':
          '"Chromium";v="158", "Not.A/Brand";v="24", "Google Chrome";v="158"',
        'sec-ch-ua-mobile': '?0',
        'sec-ch-ua-platform': '"Windows"',
        'sec-fetch-dest': 'empty',
        'sec-fetch-mode': 'cors',
        'sec-fetch-site': 'cross-site',
        'sec-fetch-storage-access': 'active',
      },
    },
  );
}
