// GitHub Pages отдаёт 404.html на неизвестные адреса: копия index.html
// позволяет открывать глубокие ссылки SPA вроде /builds/123 напрямую.
import { copyFileSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
console.log('dist/404.html создан для SPA-маршрутов');
