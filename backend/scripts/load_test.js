import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = (__ENV.BASE_URL || 'http://localhost:8080/api').replace(/\/$/, '');

export const options = {
  stages: [
    { duration: '15s', target: 10 },
    { duration: '30s', target: 30 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
};

export default function () {
  const health = http.get(`${BASE_URL}/catalog/health`);
  check(health, { 'health 200': (r) => r.status === 200 });

  const deptos = http.get(`${BASE_URL}/catalog/departamentos`);
  check(deptos, { 'departamentos 200': (r) => r.status === 200 });

  const autocomplete = http.get(`${BASE_URL}/catalog/autocomplete?termo=calculo`);
  check(autocomplete, { 'autocomplete 200': (r) => r.status === 200 });

  const buscaGeral = http.get(`${BASE_URL}/catalog/busca-geral?termo=calculo`);
  check(buscaGeral, { 'busca-geral 200': (r) => r.status === 200 });

  const professores = http.get(`${BASE_URL}/catalog/professores`);
  check(professores, { 'professores 200': (r) => r.status === 200 });

  sleep(0.5);
}
