/**
 * Desenvolvimento (`ng serve`): API Laravel local. Pelo 127.0.0.1: com `localhost` o Windows tenta o IPv6 antes
 * e cada pedido perde cerca de 200 ms, porque o `artisan serve` só escuta no IPv4.
 */
export const environment = {
  production: false,
  apiUrl: 'http://127.0.0.1:8000/api/v2/',
};
