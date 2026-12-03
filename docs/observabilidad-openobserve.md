# CI/CD y observabilidad con OpenObserve

## Arquitectura

Express sirve la interfaz web desde `public/` y la API bajo `/api`. El SDK de
OpenTelemetry instrumenta Express/HTTP y exporta trazas, logs y métricas OTLP al
Collector. El Collector exporta la telemetría de la aplicación y las métricas
del host directamente a OpenObserve. Grafana no forma parte del despliegue.

Los streams son:

- `users-api`: logs y trazas de la API; las métricas OTLP se publican en la
  funcionalidad Prometheus de OpenObserve.
- `ci_cd_events`: resultados de las pruebas y resultados de despliegue enviados
  por GitHub Actions mediante la API HTTP/JSON de OpenObserve.

## Variables y secretos

En `.env` para Docker Compose configura `OPENOBSERVE_ROOT_EMAIL` y
`OPENOBSERVE_ROOT_PASSWORD`, además de las variables actuales de Supabase y
JWT. No guardes ni compartas el archivo `.env`.

En **Settings > Secrets and variables > Actions** de GitHub, configura:

- `OPENOBSERVE_URL`: URL base accesible desde GitHub Actions (usar HTTPS en
  producción).
- `OPENOBSERVE_ROOT_EMAIL` y `OPENOBSERVE_ROOT_PASSWORD`.
- `SUPABASE_URL`, `SUPABASE_KEY` y `JWT_SECRET`.
- `DOCKER_USERNAME`, `DOCKER_TOKEN`, `EC2_HOSTNAME`, `EC2_USERNAME` y
  `EC2_SSH_KEY`.

El workflow ejecuta Jest y los flujos Playwright/pytest antes de construir la
imagen. Si cualquiera falla o el resultado no puede registrarse en OpenObserve,
el job requerido falla y Docker/SSH no se ejecutan. Tras el despliegue, se
registra su resultado con commit, rama, actor y enlace a la ejecución.

## Despliegue en EC2

El workflow copia `docker-compose.yml` y `otel-collector-config.yaml`, y
actualiza `backend` y `otel-collector`. OpenObserve conserva sus datos en el
volumen `openobserve-data`; no se publica el puerto del Collector.

Para validar la configuración en EC2:

```sh
cd /home/ec2-user/user-management-api
docker compose config -q
docker compose ps
docker compose logs --tail=100 otel-collector
```

OpenObserve se sirve en `http://<IP-publica-de-EC2>:5080` si el Security Group
permite el acceso. Restringe el puerto 5080 a las IP necesarias; para uso
permanente configura HTTPS y no abras el acceso a `0.0.0.0/0`.

## Métricas y tableros

El middleware registra cada solicitud con fecha, método, ruta, status HTTP y
duración. Las métricas `users_api_http_requests` y
`users_api_http_request_duration` incluyen atributos de ruta y código de
respuesta; al exportarse a Prometheus aparecen como
`users_api_http_requests_total` y
`users_api_http_request_duration_seconds`.

Las métricas de host configuradas incluyen CPU, memoria, interfaces de red,
lectura/escritura de disco y filesystem. La red recibida/transmitida en bytes
por segundo se deriva de `system_network_io_bytes_total`. El dashboard de
OpenObserve está en
[`openobserve/dashboards/users-api-ec2.json`](../openobserve/dashboards/users-api-ec2.json).
Impórtalo desde **Dashboards** en OpenObserve después de iniciar el servicio.
Incluye vistas de latencia, tasa de solicitudes, errores HTTP por ruta y
recursos del host.

Las instancias EC2 virtuales no exponen un sensor de temperatura física
universal y el Collector no puede inventar esa lectura. Por eso temperatura no
es una métrica disponible en esta arquitectura; si la evaluación requiere una
gráfica real, necesita una fuente de sensor compatible proporcionada por el
hardware/hipervisor.

En OpenObserve, consulta `ci_cd_events` en **Logs** para ver el estado de cada
ejecución y despliegue. Consulta los streams `users-api` en **Logs** y
**Traces** para inspeccionar operaciones y spans HTTP. En **Metrics > Explore**
puedes usar PromQL, por ejemplo:

```promql
sum by (http_route) (rate(users_api_http_requests_total[5m]))
sum by (http_route) (rate(users_api_http_requests_total{http_response_status_code=~"5.."}[5m]))
histogram_quantile(0.95, sum by (http_route, le) (rate(users_api_http_request_duration_seconds_bucket[5m])))
100 * avg(sum by (cpu) (system_cpu_utilization_ratio{state!="idle"}))
100 * system_memory_utilization_ratio{state="used"}
sum(rate(system_network_io_bytes_total{direction="receive"}[5m]))
sum(rate(system_network_io_bytes_total{direction="transmit"}[5m]))
100 * system_filesystem_utilization_ratio
```

Genera tráfico a la API para poblar series nuevas. La métrica de tasa usa una
ventana de cinco minutos; el Collector recoge métricas de host cada 30 segundos.
Para alertas, crea monitores en OpenObserve para errores 5xx, CPU, memoria y
filesystem según los umbrales operativos acordados, y verifica su canal de
notificación desde la interfaz de OpenObserve.

## Pruebas locales

Configura las variables de Supabase y `JWT_SECRET` en `.env`; el servidor carga
ese archivo al iniciar. Después:

```sh
npm ci
npm test
python -m pip install -r requirements-test.txt
python -m playwright install chromium
npm run test:e2e
```

Pytest inicia y cierra el backend automáticamente si no se proporciona
`PLAYWRIGHT_BASE_URL`. Los tests crean usuarios con identificadores únicos y
los eliminan al terminar. Se necesita una base Supabase de prueba con el schema
`users`; no ejecutes pruebas de escritura contra datos de producción.
