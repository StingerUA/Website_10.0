# Ay'da Meditasyon: исходники сборки

Игра: `games/moon-meditation/`. Здесь скрипты, которыми сделаны её файлы (пути внутри рассчитаны на рабочую папку Claude).

- `timeline.json`: время фраз и вдохов. После правки: `audio.py` и `timeline.js` в игре.
- `audio.py`: раскладывает турецкую запись по времени и синтезирует музыку.
- `relief.py`: объёмный Albamen из картинки (вырез + карта глубины).
- `moon.c`, `prep.py`: поверхность Луны, камни, Млечный Путь, звёзды, Земля.

После изменения любого файла игры увеличь номер `CACHE` в `games/moon-meditation/sw.js`.

Источники: Земля: Solar System Scope, CC BY 4.0 (через примеры three.js). Звёзды: каталог d3-celestial, BSD. Шрифты Forum и Figtree: OFL. three.js: MIT.
