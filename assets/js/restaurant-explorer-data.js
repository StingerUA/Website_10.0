/* AlbaSpace AR Menu — dish catalogue and ingredient data.
 *
 * Edit this file to change dishes, prices or ingredients; the viewer
 * (restaurant-explorer.js) reads everything from window.ALBA_RESTAURANT_DATA.
 *
 * Ingredient fields
 *   amount + unit   portion size ('g' or 'ml')
 *   kcal            energy for that amount
 *   allergens       keys from `allergens` below
 *   color           main colour of the 3D layer
 *   shape           procedural 3D layer used in the “ingredients” view
 *   match           names of meshes / materials inside the GLB that ARE this
 *                   ingredient (then the real mesh is used instead of a shape)
 *   at              [x, z] position on the dish (−1…1) for layout: 'spread'
 *   model           optional GLB of this ingredient alone (path relative to
 *                   modelBase, or absolute). Replaces the procedural shape —
 *                   use it for photoreal ingredients made in Blender.
 *
 * Dish fields: model (AR/2K GLB in modelBase), hd (4K original in hdBase),
 * arScale (size in AR), exposure, base (plate/board mesh names to keep solid),
 * layout ('stack' by default, 'spread' when ingredients lie side by side).
 *
 * IMPORTANT: amounts, calories and allergens below are sample values.
 * Replace them with the restaurant's own recipe cards before public use.
 */
window.ALBA_RESTAURANT_DATA = {
  version: '2026-12-16',
  modelBase: '/assets/models/restaurant/ar/',
  // 4K-texture originals for the HD view (same geometry as the AR models).
  hdBase: '/assets/models/restaurant/',
  posterBase: '/assets/images/restaurant/menu/',
  assetVersion: 'restaurant-posters-soup-5',

  allergens: {
    gluten:    { tr: 'Gluten',        ru: 'Глютен',    en: 'Gluten' },
    milk:      { tr: 'Süt',           ru: 'Молоко',    en: 'Milk' },
    egg:       { tr: 'Yumurta',       ru: 'Яйца',      en: 'Egg' },
    nuts:      { tr: 'Kabuklu yemiş', ru: 'Орехи',     en: 'Tree nuts' },
    sesame:    { tr: 'Susam',         ru: 'Кунжут',    en: 'Sesame' },
    soy:       { tr: 'Soya',          ru: 'Соя',       en: 'Soy' },
    celery:    { tr: 'Kereviz',       ru: 'Сельдерей', en: 'Celery' },
    mustard:   { tr: 'Hardal',        ru: 'Горчица',   en: 'Mustard' },
    sulphites: { tr: 'Sülfit',        ru: 'Сульфиты',  en: 'Sulphites' }
  },

  categories: [
    {
      id: 'meat',
      label: { tr: 'ET YEMEKLERİ', ru: 'МЯСНЫЕ БЛЮДА', en: 'MAINS' },
      items: [
        {
          id: 'tavuk-doner-durum',
          model: 'realistic-turkish-shawarma.glb',
          poster: 'tavuk-doner-durum.webp',
          exposure: 1.05,
          price: '₺ 620',
          name: { tr: 'Tavuk Döner Dürüm', ru: 'Куриный донер-дюрюм', en: 'Chicken Döner Wrap' },
          desc: {
            tr: 'Lavaş içinde döner et, domates ve taze sebzelerle servis edilir.',
            ru: 'Донер в лаваше с помидором и свежими овощами.',
            en: 'Chicken döner rolled in lavash with tomato and fresh vegetables.'
          },
          alt: {
            tr: 'Lavaş, et ve taze sebzelerle hazırlanmış tavuk döner dürüm 3D modeli',
            ru: '3D-модель куриного донер-дюрюма с лавашом и свежими овощами',
            en: '3D model of a chicken döner wrap'
          },
          ingredients: [
            { id: 'lavas', amount: 80, unit: 'g', kcal: 230, allergens: ['gluten'], color: '#e8cc93',
              name: { tr: 'Lavaş', ru: 'Лаваш', en: 'Lavash' },
              note: { tr: 'İnce, taş fırında pişmiş buğday lavaşı.', ru: 'Тонкий пшеничный лаваш из каменной печи.', en: 'Thin stone-baked wheat flatbread.' },
              shape: { type: 'disc', thick: 0.06, wave: 0.16, size: 1.12, speckle: '#c4914d' } },
            { id: 'sos', amount: 30, unit: 'g', kcal: 40, allergens: ['milk'], color: '#f4efe0',
              name: { tr: 'Sarımsaklı yoğurt sosu', ru: 'Чесночный йогуртовый соус', en: 'Garlic yoghurt sauce' },
              shape: { type: 'drizzle', turns: 3.2 } },
            { id: 'tavuk', amount: 120, unit: 'g', kcal: 215, allergens: [], color: '#c98a4b',
              name: { tr: 'Tavuk döner', ru: 'Куриный донер', en: 'Chicken döner' },
              note: { tr: 'Marine edilmiş, dikey şişte pişmiş tavuk but.', ru: 'Маринованное бедро, жаренное на вертикальном вертеле.', en: 'Marinated thigh, roasted on a vertical spit.' },
              shape: { type: 'strips', count: 18 } },
            { id: 'domates', amount: 30, unit: 'g', kcal: 6, allergens: [], color: '#d8432c',
              name: { tr: 'Domates', ru: 'Помидор', en: 'Tomato' },
              shape: { type: 'slices', count: 4, inner: '#ef7b5c' } },
            { id: 'sogan', amount: 20, unit: 'g', kcal: 9, allergens: [], color: '#b45f95',
              name: { tr: 'Sumaklı soğan', ru: 'Лук с сумахом', en: 'Onion with sumac' },
              shape: { type: 'rings', count: 6 } },
            { id: 'tursu', amount: 20, unit: 'g', kcal: 3, allergens: [], color: '#8fa441',
              name: { tr: 'Turşu', ru: 'Маринованные огурцы', en: 'Pickles' },
              shape: { type: 'slices', count: 5, r: 0.2, inner: '#c9d07f' } },
            { id: 'yesillik', amount: 15, unit: 'g', kcal: 3, allergens: [], color: '#6aa83c',
              name: { tr: 'Marul ve maydanoz', ru: 'Салат и петрушка', en: 'Lettuce and parsley' },
              shape: { type: 'leaves', count: 6 } }
          ]
        },
        {
          id: 'doner-kebab',
          model: 'realistic-turkish-doner-kebab/scene.gltf',
          poster: 'doner-kebab.webp',
          exposure: 1.05,
          price: '₺ 590',
          name: { tr: 'Döner Kebab', ru: 'Донер-кебаб', en: 'Döner Kebab' },
          desc: {
            tr: 'Et, soğan ve taze yeşilliklerle servis edilen döner kebap.',
            ru: 'Донер-кебаб с мясом, луком и свежей зеленью.',
            en: 'Döner kebab with meat, onion and fresh greens.'
          },
          alt: {
            tr: 'Et, soğan ve taze yeşilliklerle hazırlanmış döner kebap 3D modeli',
            ru: '3D-модель донер-кебаба с мясом, луком и зеленью',
            en: '3D model of a döner kebab'
          },
          // This model is built from real separate meshes — the viewer pulls
          // the actual parts apart instead of drawing procedural layers.
          ingredients: [
            { id: 'ekmek', match: ['bread'], amount: 90, unit: 'g', kcal: 260, allergens: ['gluten'], color: '#e3c08a',
              name: { tr: 'Lavaş ekmeği', ru: 'Лепёшка', en: 'Flatbread' },
              note: { tr: 'Her siparişte ızgarada ısıtılır.', ru: 'Подогревается на гриле перед подачей.', en: 'Warmed on the grill for every order.' } },
            { id: 'et', match: ['patty'], amount: 120, unit: 'g', kcal: 290, allergens: [], color: '#8a4b2b',
              name: { tr: 'Dana döner eti', ru: 'Говяжий донер', en: 'Beef döner' },
              note: { tr: 'Baharatlı, ince dilimlenmiş dana eti.', ru: 'Пряная тонко нарезанная говядина.', en: 'Spiced, thinly shaved beef.' } },
            { id: 'marul', match: ['lettuce'], amount: 20, unit: 'g', kcal: 3, allergens: [], color: '#78b347',
              name: { tr: 'Marul', ru: 'Листья салата', en: 'Lettuce' } },
            { id: 'sogan', match: ['onion'], amount: 20, unit: 'g', kcal: 8, allergens: [], color: '#e8d8e6',
              name: { tr: 'Soğan', ru: 'Лук', en: 'Onion' } },
            { id: 'domates', match: ['tomato'], amount: 30, unit: 'g', kcal: 6, allergens: [], color: '#d8432c',
              name: { tr: 'Domates', ru: 'Помидор', en: 'Tomato' } }
          ]
        },
        {
          id: 'izgara-steak',
          model: 'realistic-grilled-steak.glb',
          hd: 'realistic-grilled-steak.glb',
          poster: 'grilled-steak-board.webp',
          price: '₺ 640',
          layout: 'spread',
          name: { tr: 'Izgara Steak Tahtası', ru: 'Стейк на доске', en: 'Grilled Steak Board' },
          desc: {
            tr: 'Biber, lavaş ve taze yeşilliklerle servis edilen steak.',
            ru: 'Стейк с перцем, лавашом и свежей зеленью.',
            en: 'Steak served with peppers, lavash and fresh herbs.'
          },
          alt: {
            tr: 'Biber, lavaş ve yeşillikli ahşap tahtada steak 3D modeli',
            ru: '3D-модель стейка на доске с перцем, лавашом и зеленью',
            en: '3D model of a grilled steak on a wooden board'
          },
          ingredients: [
            { id: 'lavas', at: [0.5, -0.45], amount: 40, unit: 'g', kcal: 115, allergens: ['gluten'], color: '#e2c088',
              name: { tr: 'Lavaş', ru: 'Лаваш', en: 'Lavash' },
              shape: { type: 'disc', thick: 0.07, wave: 0.12, size: 0.5, speckle: '#b9874a' } },
            { id: 'steak', at: [-0.05, 0.08], amount: 220, unit: 'g', kcal: 480, allergens: [], color: '#6b3a22',
              name: { tr: 'Dana antrikot', ru: 'Говяжий антрекот', en: 'Beef rib-eye' },
              note: { tr: 'Közde, orta pişmiş servis edilir.', ru: 'Жарится на углях, подаётся medium.', en: 'Charcoal-grilled, served medium.' },
              shape: { type: 'slab', size: 0.62 } },
            { id: 'biber', at: [-0.62, 0.0], amount: 50, unit: 'g', kcal: 14, allergens: [], color: '#4f8a2a',
              name: { tr: 'Közlenmiş sivri biber', ru: 'Печёный острый перец', en: 'Roasted green peppers' },
              shape: { type: 'pods', count: 4, size: 0.5 } },
            { id: 'domates', at: [0.05, -0.62], amount: 40, unit: 'g', kcal: 8, allergens: [], color: '#d23b24',
              name: { tr: 'Közlenmiş domates', ru: 'Печёный помидор', en: 'Roasted tomato' },
              shape: { type: 'slices', count: 3, size: 0.42, inner: '#e8684a' } },
            { id: 'otlar', at: [0.55, 0.42], amount: 15, unit: 'g', kcal: 4, allergens: [], color: '#4c8c3a',
              name: { tr: 'Taze otlar', ru: 'Свежие травы', en: 'Fresh herbs' },
              shape: { type: 'leaves', count: 6, size: 0.45, narrow: true } },
            { id: 'tereyagi', at: [-0.05, 0.08], amount: 10, unit: 'g', kcal: 72, allergens: ['milk'], color: '#f2d27a',
              name: { tr: 'Biberiyeli tereyağı', ru: 'Масло с розмарином', en: 'Rosemary butter' },
              shape: { type: 'drizzle', turns: 2, size: 0.5 } }
          ]
        }
      ]
    },
    {
      id: 'dessert',
      label: { tr: 'TATLILAR', ru: 'ДЕСЕРТЫ', en: 'DESSERTS' },
      items: [
        {
          id: 'alba-kirazli-pasta',
          model: 'realistic-dessert-cake-plated.glb',
          poster: 'alba-cherry-cake.webp',
          price: '₺ 260',
          base: ['porcelain'],
          name: { tr: 'Alba Kirazlı Pasta', ru: 'Вишнёвый торт Alba', en: 'Alba Cherry Cake' },
          desc: {
            tr: 'Beyaz glazür ve kirazlarla süslenmiş katlı pandispanya.',
            ru: 'Слоёный бисквит с белой глазурью и вишней.',
            en: 'Layered sponge with white glaze and cherries.'
          },
          alt: {
            tr: 'Beyaz glazür ve kirazlı katlı pasta 3D modeli',
            ru: '3D-модель слоёного торта с белой глазурью и вишней',
            en: '3D model of a layered cherry cake'
          },
          ingredients: [
            { id: 'pandispanya', amount: 60, unit: 'g', kcal: 175, allergens: ['gluten', 'egg', 'milk'], color: '#e8bd6e',
              name: { tr: 'Pandispanya', ru: 'Бисквит', en: 'Sponge cake' },
              note: { tr: 'Her sabah taze pişirilir.', ru: 'Выпекается каждое утро.', en: 'Baked fresh every morning.' },
              shape: { type: 'disc', thick: 0.42, speckle: '#d29d4f' } },
            { id: 'krema', amount: 35, unit: 'g', kcal: 120, allergens: ['milk'], color: '#fbf6ea',
              name: { tr: 'Kremşanti', ru: 'Взбитые сливки', en: 'Whipped cream' },
              shape: { type: 'disc', thick: 0.16, wave: 0.04 } },
            { id: 'kiraz-dolgu', amount: 25, unit: 'g', kcal: 45, allergens: [], color: '#b3243a',
              name: { tr: 'Kiraz dolgusu', ru: 'Вишнёвая начинка', en: 'Cherry filling' },
              shape: { type: 'liquid', thick: 0.1, size: 0.92 } },
            { id: 'glazur', amount: 25, unit: 'g', kcal: 135, allergens: ['milk', 'soy'], color: '#fffaf0',
              name: { tr: 'Beyaz çikolata glazür', ru: 'Глазурь из белого шоколада', en: 'White chocolate glaze' },
              shape: { type: 'disc', thick: 0.1, wave: 0.03, size: 1.02 } },
            { id: 'kiraz', amount: 30, unit: 'g', kcal: 19, allergens: [], color: '#a3122a',
              name: { tr: 'Taze kiraz', ru: 'Свежая черешня', en: 'Fresh cherries' },
              shape: { type: 'spheres', count: 8, r: 0.15, stems: true, ring: true } }
          ]
        },
        {
          id: 'cilekli-cikolatali-pasta',
          model: 'strawberry-chocolate-cake-plated.glb',
          poster: 'strawberry-chocolate-cake.webp',
          price: '₺ 280',
          base: ['porcelain'],
          name: { tr: 'Çilekli Çikolatalı Pasta', ru: 'Клубнично-шоколадный торт', en: 'Strawberry Chocolate Cake' },
          desc: {
            tr: 'Çilek, çikolata kaplama ve yumuşak kek katmanlarıyla hazırlanan pasta.',
            ru: 'Шоколадный торт с клубникой, глазурью и мягкими бисквитными слоями.',
            en: 'Soft chocolate layers with a ganache coating and strawberries.'
          },
          alt: {
            tr: 'Çilek ve çikolata kaplamalı pasta 3D modeli',
            ru: '3D-модель шоколадного торта с клубникой',
            en: '3D model of a strawberry chocolate cake'
          },
          ingredients: [
            { id: 'kek', amount: 70, unit: 'g', kcal: 255, allergens: ['gluten', 'egg', 'milk'], color: '#4a2516',
              name: { tr: 'Kakaolu kek', ru: 'Шоколадный бисквит', en: 'Cocoa sponge' },
              shape: { type: 'disc', thick: 0.42, speckle: '#2f160c' } },
            { id: 'krema', amount: 25, unit: 'g', kcal: 85, allergens: ['milk'], color: '#f6ead8',
              name: { tr: 'Krema', ru: 'Крем', en: 'Cream' },
              shape: { type: 'disc', thick: 0.12, wave: 0.03 } },
            { id: 'ganaj', amount: 35, unit: 'g', kcal: 175, allergens: ['milk', 'soy'], color: '#2b140b',
              name: { tr: 'Bitter çikolata ganaj', ru: 'Ганаш из тёмного шоколада', en: 'Dark chocolate ganache' },
              note: { tr: '%70 kakaolu bitter çikolata ile.', ru: 'На тёмном шоколаде 70 %.', en: 'Made with 70 % dark chocolate.' },
              shape: { type: 'liquid', thick: 0.12, size: 1.02, gloss: true } },
            { id: 'cilek', amount: 45, unit: 'g', kcal: 15, allergens: [], color: '#d22a35',
              name: { tr: 'Taze çilek', ru: 'Свежая клубника', en: 'Fresh strawberries' },
              shape: { type: 'berries', count: 6 } }
          ]
        },
        {
          id: 'orman-meyveli-kup',
          model: 'realistic-layered-dessert-cup.glb',
          hd: 'realistic-layered-dessert-cup.glb',
          poster: 'forest-berry-cup.webp',
          price: '₺ 240',
          name: { tr: 'Orman Meyveli Kup', ru: 'Десерт с лесными ягодами', en: 'Forest Berry Cup' },
          desc: {
            tr: 'Krema, orman meyveleri ve ahşap kaşıkla servis edilen katlı tatlı.',
            ru: 'Слоёный десерт со сливками, лесными ягодами и деревянной ложкой.',
            en: 'Layered dessert with cream and forest berries.'
          },
          alt: {
            tr: 'Kremalı orman meyveli katlı tatlı kupu 3D modeli',
            ru: '3D-модель слоёного десерта со сливками и лесными ягодами',
            en: '3D model of a layered forest berry dessert cup'
          },
          ingredients: [
            { id: 'biskuvi', amount: 25, unit: 'g', kcal: 120, allergens: ['gluten', 'milk'], color: '#b98a52',
              name: { tr: 'Bisküvi tabanı', ru: 'Песочная крошка', en: 'Biscuit base' },
              shape: { type: 'cubes', count: 22, s: 0.13 } },
            { id: 'frambuaz-sos', amount: 25, unit: 'g', kcal: 40, allergens: [], color: '#8e1f3f',
              name: { tr: 'Frambuaz sosu', ru: 'Малиновый соус', en: 'Raspberry coulis' },
              shape: { type: 'liquid', thick: 0.14 } },
            { id: 'mascarpone', amount: 60, unit: 'g', kcal: 210, allergens: ['milk', 'egg'], color: '#f7f1e4',
              name: { tr: 'Mascarpone krema', ru: 'Крем маскарпоне', en: 'Mascarpone cream' },
              shape: { type: 'disc', thick: 0.32, wave: 0.05 } },
            { id: 'orman-meyveleri', amount: 45, unit: 'g', kcal: 22, allergens: [], color: '#3b2f6e',
              name: { tr: 'Orman meyveleri', ru: 'Лесные ягоды', en: 'Forest berries' },
              note: { tr: 'Yaban mersini, ahududu ve böğürtlen.', ru: 'Черника, малина и ежевика.', en: 'Blueberries, raspberries and blackberries.' },
              shape: { type: 'spheres', count: 12, r: 0.13, colors: ['#2c2f6b', '#c2224a', '#2a0f24', '#3b4290'] } },
            { id: 'cilek', amount: 25, unit: 'g', kcal: 8, allergens: [], color: '#d22a35',
              name: { tr: 'Çilek', ru: 'Клубника', en: 'Strawberry' },
              shape: { type: 'berries', count: 3 } }
          ]
        }
      ]
    },
    {
      id: 'soup',
      label: { tr: 'ÇORBALAR', ru: 'СУПЫ', en: 'SOUPS' },
      items: [
        {
          id: 'seramik-kase-corba',
          model: 'realistic-soup.glb',
          hd: 'realistic-soup.glb',
          poster: 'realistic-soup.webp',
          exposure: 0.78,
          price: '₺ 190',
          name: { tr: 'Seramik Kasede Çorba', ru: 'Суп в керамической миске', en: 'Soup in a Clay Bowl' },
          desc: {
            tr: 'Seramik kasede servis edilen sıcak ve yoğun kıvamlı restoran çorbası.',
            ru: 'Горячий густой ресторанный суп, поданный в керамической миске.',
            en: 'Hot, velvety restaurant soup served in a clay bowl.'
          },
          alt: {
            tr: 'Seramik kasede servis edilen sıcak restoran çorbası 3D modeli',
            ru: '3D-модель горячего супа в керамической миске',
            en: '3D model of a soup in a clay bowl'
          },
          ingredients: [
            { id: 'sebze-suyu', amount: 200, unit: 'ml', kcal: 20, allergens: ['celery'], color: '#e9c46a',
              name: { tr: 'Sebze suyu', ru: 'Овощной бульон', en: 'Vegetable stock' },
              shape: { type: 'liquid', thick: 0.3 } },
            { id: 'mercimek', amount: 60, unit: 'g', kcal: 210, allergens: [], color: '#e07b39',
              name: { tr: 'Kırmızı mercimek', ru: 'Красная чечевица', en: 'Red lentils' },
              note: { tr: 'Ağırlık kuru mercimek içindir.', ru: 'Вес указан для сухой чечевицы.', en: 'Weight given for dry lentils.' },
              shape: { type: 'spheres', count: 46, r: 0.055, flat: true } },
            { id: 'havuc', amount: 30, unit: 'g', kcal: 12, allergens: [], color: '#f08a24',
              name: { tr: 'Havuç', ru: 'Морковь', en: 'Carrot' },
              shape: { type: 'cubes', count: 12, s: 0.12 } },
            { id: 'sogan', amount: 25, unit: 'g', kcal: 10, allergens: [], color: '#f1e6cf',
              name: { tr: 'Soğan', ru: 'Лук', en: 'Onion' },
              shape: { type: 'cubes', count: 12, s: 0.1 } },
            { id: 'tereyagi', amount: 10, unit: 'g', kcal: 72, allergens: ['milk'], color: '#f6d365',
              name: { tr: 'Tereyağı', ru: 'Сливочное масло', en: 'Butter' },
              shape: { type: 'drizzle', turns: 2.4 } }
          ]
        }
      ]
    },
    {
      id: 'drink',
      label: { tr: 'İÇECEKLER', ru: 'НАПИТКИ', en: 'DRINKS' },
      items: [
        {
          id: 'cilekli-yogurt',
          model: 'realistic-yogurt-drink.glb',
          hd: 'realistic-yogurt-drink.glb',
          poster: 'strawberry-yogurt.webp',
          arScale: 0.5,
          price: '₺ 145',
          name: { tr: 'Çilekli Yoğurt', ru: 'Клубничный йогурт', en: 'Strawberry Yoghurt Drink' },
          desc: {
            tr: 'Soğuk çilekli yoğurt içeceği.',
            ru: 'Охлаждённый клубничный йогуртовый напиток.',
            en: 'Chilled strawberry yoghurt drink.'
          },
          alt: {
            tr: 'Çilekli yoğurt içeceği şişesi 3D modeli',
            ru: '3D-модель бутылки клубничного йогурта',
            en: '3D model of a strawberry yoghurt bottle'
          },
          ingredients: [
            { id: 'cilek-pure', amount: 50, unit: 'g', kcal: 20, allergens: [], color: '#e2536b',
              name: { tr: 'Çilek püresi', ru: 'Клубничное пюре', en: 'Strawberry purée' },
              shape: { type: 'liquid', thick: 0.3 } },
            { id: 'yogurt', amount: 180, unit: 'ml', kcal: 120, allergens: ['milk'], color: '#f6dfe5',
              name: { tr: 'Yoğurt ve süt', ru: 'Йогурт с молоком', en: 'Yoghurt and milk' },
              note: { tr: 'Günlük taze, şeker ilavesiz yoğurt.', ru: 'Свежий йогурт без добавленного сахара.', en: 'Fresh daily, no added sugar.' },
              shape: { type: 'liquid', thick: 0.6 } },
            { id: 'bal', amount: 15, unit: 'g', kcal: 46, allergens: [], color: '#e8a93a',
              name: { tr: 'Bal', ru: 'Мёд', en: 'Honey' },
              shape: { type: 'drizzle', turns: 2.2 } }
          ]
        },
        {
          id: 'alba-kahve',
          model: 'realistic-coffee-cup.glb',
          hd: 'realistic-coffee-cup.glb',
          poster: 'alba-coffee.webp',
          arScale: 0.5,
          price: '₺ 135',
          name: { tr: 'Alba Kahve', ru: 'Кофе Alba', en: 'Alba Coffee' },
          desc: {
            tr: 'Kapaklı detaylı bardakta aromatik kahve.',
            ru: 'Ароматный кофе в детализированном стакане с крышкой.',
            en: 'Aromatic coffee in a lidded cup.'
          },
          alt: {
            tr: 'Kapaklı kahve bardağı 3D modeli',
            ru: '3D-модель стакана кофе с крышкой',
            en: '3D model of a lidded coffee cup'
          },
          ingredients: [
            { id: 'espresso', amount: 60, unit: 'ml', kcal: 5, allergens: [], color: '#3b2416',
              name: { tr: 'Çift shot espresso', ru: 'Двойной эспрессо', en: 'Double espresso' },
              note: { tr: 'Alba harmanı, orta kavrum.', ru: 'Купаж Alba, средняя обжарка.', en: 'Alba blend, medium roast.' },
              shape: { type: 'liquid', thick: 0.3 } },
            { id: 'sut', amount: 180, unit: 'ml', kcal: 110, allergens: ['milk'], color: '#efe4d2',
              name: { tr: 'Buharda ısıtılmış süt', ru: 'Молоко, нагретое паром', en: 'Steamed milk' },
              shape: { type: 'liquid', thick: 0.6 } },
            { id: 'kopuk', amount: 30, unit: 'ml', kcal: 15, allergens: ['milk'], color: '#fbf7ef',
              name: { tr: 'Süt köpüğü', ru: 'Молочная пена', en: 'Milk foam' },
              shape: { type: 'foam' } }
          ]
        },
        {
          id: 'cilekli-limonata',
          model: 'realistic-strawberry-lemonade.glb',
          hd: 'realistic-strawberry-lemonade.glb',
          poster: 'strawberry-lemonade.webp',
          arScale: 0.5,
          price: '₺ 155',
          name: { tr: 'Çilekli Limonata', ru: 'Клубничный лимонад', en: 'Strawberry Lemonade' },
          desc: {
            tr: 'Limon, nane ve çilek katmanlarıyla serinletici limonata.',
            ru: 'Освежающий лимонад с лимоном, мятой и клубникой.',
            en: 'Refreshing lemonade with lemon, mint and strawberry layers.'
          },
          alt: {
            tr: 'Limon ve naneli çilekli limonata 3D modeli',
            ru: '3D-модель клубничного лимонада с лимоном и мятой',
            en: '3D model of a strawberry lemonade'
          },
          ingredients: [
            { id: 'cilek-surubu', amount: 30, unit: 'ml', kcal: 75, allergens: [], color: '#e4485d',
              name: { tr: 'Çilek şurubu', ru: 'Клубничный сироп', en: 'Strawberry syrup' },
              shape: { type: 'liquid', thick: 0.18 } },
            { id: 'limon-suyu', amount: 40, unit: 'ml', kcal: 10, allergens: [], color: '#f5df5e',
              name: { tr: 'Taze limon suyu', ru: 'Свежий лимонный сок', en: 'Fresh lemon juice' },
              shape: { type: 'liquid', thick: 0.22, opacity: 0.72 } },
            { id: 'soda', amount: 200, unit: 'ml', kcal: 0, allergens: [], color: '#a9e4ff',
              name: { tr: 'Soda', ru: 'Газированная вода', en: 'Sparkling water' },
              shape: { type: 'liquid', thick: 0.5, opacity: 0.42, bubbles: true } },
            { id: 'buz', amount: 60, unit: 'g', kcal: 0, allergens: [], color: '#e8f8ff',
              name: { tr: 'Buz', ru: 'Лёд', en: 'Ice' },
              shape: { type: 'cubes', count: 7, s: 0.3, glass: true } },
            { id: 'cilek', amount: 30, unit: 'g', kcal: 10, allergens: [], color: '#d22a35',
              name: { tr: 'Çilek', ru: 'Клубника', en: 'Strawberry' },
              shape: { type: 'berries', count: 3 } },
            { id: 'limon', amount: 15, unit: 'g', kcal: 4, allergens: [], color: '#f3d23b',
              name: { tr: 'Limon dilimi', ru: 'Долька лимона', en: 'Lemon slice' },
              shape: { type: 'slices', count: 2, r: 0.32, inner: '#fbeea0', rind: '#f0c419' } },
            { id: 'nane', amount: 3, unit: 'g', kcal: 1, allergens: [], color: '#3fa34d',
              name: { tr: 'Taze nane', ru: 'Свежая мята', en: 'Fresh mint' },
              shape: { type: 'leaves', count: 5 } }
          ]
        }
      ]
    }
  ]
};
