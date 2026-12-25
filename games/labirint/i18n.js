/* AR Labirent — all texts. The language comes from <html lang>. */
const T = {
  tr: {
    title: 'AR Labirent', rest: 'Ay herkese açık. Diğer dünyalar ve Derin Uzay, ücretsiz Alba Space hesabıyla açılır.', games: 'Oyunlar', gamesUrl: '/games/', camera: 'Kamerayla oyna', table: 'Masaya yerleştir', plain: 'Kamerasız oyna', play: 'Oyna', onPhone: 'Telefonda açarsan telefonu eğerek ve kamerayla oynanır.', loading: 'Yükleniyor…', retry: 'Tekrar dene', noGL: 'Bu tarayıcıda 3D açılmıyor', noGLText: 'Oyunu Chrome veya Safari’nin güncel sürümünde aç.', failed: 'Labirent yüklenemedi. İnternet bağlantını kontrol et.',
    gravity: 'Yerçekimi', unit: 'm/s²', ratio: 'Dünya’nın {x} katı', earth: 'Dünya ile aynı', locked: '12 yıldız toplayınca açılır. Şu an {n} yıldızın var.', depth: 'Derinlik {n}', deepest: 'En derin: {n}', stars: '{n} / 3 yıldız', pick: 'Dünya seç',
    hintTilt: 'Telefonu tepsi gibi tut ve yavaşça eğ', hintStick: 'Parmağını sürükle, tahta o yöne eğilsin', hintKeys: 'Ok tuşlarıyla ya da fareyle sürükleyerek eğ', scan: 'Telefonu masanın üzerinde yavaşça gezdir', tap: 'Yerleştirmek için ekrana dokun',
    level: 'Tutuşu sıfırla', levelDone: 'Şu anki tutuşun düz sayılıyor', gateOpen: 'Anahtar sende, kapı açıldı',
    pause: 'Duraklat', paused: 'Mola', resume: 'Devam et', restart: 'Baştan başla', worlds: 'Dünyalar', control: 'Kontrol', byTilt: 'Telefonu eğ', byStick: 'Parmakla', move: 'Yerini değiştir', bigger: 'Büyüt', smaller: 'Küçült', soundOn: 'Sesi aç', soundOff: 'Sesi kapat',
    win: 'Başardın!', time: 'Süre', best: 'En iyi', record: 'Yeni rekor', falls: 'Düşüş', next: 'Sıradaki: {w}', deeper: 'Daha derine', again: 'Tekrar oyna', opened: 'Derin Uzay açıldı', tells: 'Albamen anlatıyor',
    noCam: 'Kamera açılamadı, kamerasız devam ediyoruz', noTilt: 'Eğim sensörü yok, parmağınla sürükle', noTable: 'Masa modu bu telefonda başlamadı',
    w: {
      moon: ['Ay', 'Top ağır ağır yuvarlanır. Yıldızları topla, yeşil ışığa ulaş.', 'Dünya’da 30\u00a0kg gelen biri, Ay’daki tartıda yaklaşık 5\u00a0kg görür.'],
      mercury: ['Merkür', 'Kraterlere dikkat. Düşersen son yıldızından devam edersin.', 'Merkür’de bir yıl yalnızca 88 Dünya günü sürer. Güneş’e en yakın ve en küçük gezegendir.'],
      mars: ['Mars', 'Çıkış kilitli. Önce anahtarı bul.', 'Güneş Sistemi’nin en yüksek yanardağı Mars’ta: Olympus Mons, Everest’in yaklaşık 2,5 katı yüksekliğinde.'],
      uranus: ['Uranüs', 'Zemin buz gibi kaygan. Erken yavaşla.', 'Uranüs yan yatmış döner: ekseni yaklaşık 98\u00a0derece eğiktir.'],
      venus: ['Venüs', 'Alevler yanıp söner. Sönmesini bekle, sonra geç.', 'En sıcak gezegen Venüs’tür. Yüzeyi yaklaşık 465\u00a0°C, bu sıcaklıkta kurşun erir.'],
      saturn: ['Satürn', 'Bir halkadan gir, diğerinden çık.', 'Satürn’ün halkaları milyarlarca buz ve kaya parçasından oluşur. Kimi toz kadar küçük, kimi ev kadar büyüktür.'],
      neptune: ['Neptün', 'Rüzgâr topu geri iter. Ona karşı daha çok eğ.', 'Güneş Sistemi’nin en hızlı rüzgârları Neptün’de eser: saatte 2.000\u00a0km’den hızlı.'],
      jupiter: ['Jüpiter', 'Top çok hızlanır. Anahtarı bul, fırtınanın gözüne düşme.', 'Büyük Kırmızı Leke, Dünya’dan büyük bir fırtınadır ve en az 150 yıldır sürüyor.'],
      deep: ['Derin Uzay', 'Her derinlikte yeni bir labirent. Ne kadar ileri gidebilirsin?', '']
    }
  },
  en: {
    title: 'AR Maze', rest: 'The Moon is open to everyone. The other worlds and Deep Space open with a free Alba Space account.', games: 'Games', gamesUrl: '/eng/games/', camera: 'Play with camera', table: 'Place on a table', plain: 'Play without camera', play: 'Play', onPhone: 'Open it on a phone to play by tilting, over your camera.', loading: 'Loading…', retry: 'Try again', noGL: '3D does not work in this browser', noGLText: 'Open the game in an up-to-date Chrome or Safari.', failed: 'The maze did not load. Check your internet connection.',
    gravity: 'Gravity', unit: 'm/s²', ratio: '{x} of Earth’s', earth: 'Same as Earth', locked: 'Opens when you collect 12 stars. You have {n}.', depth: 'Depth {n}', deepest: 'Deepest: {n}', stars: '{n} of 3 stars', pick: 'Choose a world',
    hintTilt: 'Hold the phone like a tray and tilt it gently', hintStick: 'Drag your finger to tilt the board that way', hintKeys: 'Tilt with the arrow keys, or drag with the mouse', scan: 'Move the phone slowly above the table', tap: 'Tap the screen to place the maze',
    level: 'Reset grip', levelDone: 'The way you hold it now counts as level', gateOpen: 'You have the key, the gate is open',
    pause: 'Pause', paused: 'Paused', resume: 'Continue', restart: 'Start over', worlds: 'Worlds', control: 'Control', byTilt: 'Tilt the phone', byStick: 'Finger', move: 'Move it', bigger: 'Bigger', smaller: 'Smaller', soundOn: 'Turn sound on', soundOff: 'Turn sound off',
    win: 'You made it!', time: 'Time', best: 'Best', record: 'New record', falls: 'Falls', next: 'Next: {w}', deeper: 'Go deeper', again: 'Play again', opened: 'Deep Space is open', tells: 'Albaman says',
    noCam: 'The camera did not open, playing without it', noTilt: 'No tilt sensor here, drag with your finger', noTable: 'Table mode did not start on this phone',
    w: {
      moon: ['Moon', 'The ball rolls slowly here. Collect the stars and reach the green light.', 'Someone who weighs 30\u00a0kg on Earth would read about 5\u00a0kg on a scale on the Moon.'],
      mercury: ['Mercury', 'Mind the craters. If you fall, you go on from your last star.', 'A year on Mercury is only 88 Earth days. It is the smallest planet and the closest to the Sun.'],
      mars: ['Mars', 'The way out is locked. Find the key first.', 'The tallest volcano in the Solar System is on Mars: Olympus Mons, about 2.5 times as high as Everest.'],
      uranus: ['Uranus', 'The ground is slippery ice. Slow down early.', 'Uranus spins lying on its side: its axis is tilted by about 98 degrees.'],
      venus: ['Venus', 'The flames switch on and off. Wait until they stop, then go.', 'Venus is the hottest planet. Its surface is about 465\u00a0°C, hot enough to melt lead.'],
      saturn: ['Saturn', 'Roll into one ring and come out of the other.', 'Saturn’s rings are billions of pieces of ice and rock, some as small as dust and some as big as a house.'],
      neptune: ['Neptune', 'The wind pushes the ball back. Tilt harder against it.', 'Neptune has the fastest winds in the Solar System, over 2,000\u00a0km per hour.'],
      jupiter: ['Jupiter', 'The ball gets very fast. Find the key and stay out of the eye of the storm.', 'The Great Red Spot is a storm bigger than Earth, and it has lasted at least 150 years.'],
      deep: ['Deep Space', 'A new maze at every depth. How far can you go?', '']
    }
  },
  ru: {
    title: 'AR-лабиринт', rest: 'Луна открыта всем. Остальные миры и Дальний космос открываются с бесплатным аккаунтом Alba Space.', games: 'Игры', gamesUrl: '/rus/games/', camera: 'Играть с камерой', table: 'Поставить на стол', plain: 'Играть без камеры', play: 'Играть', onPhone: 'На телефоне можно играть наклоном и с камерой.', loading: 'Загрузка…', retry: 'Попробовать снова', noGL: 'В этом браузере не работает 3D', noGLText: 'Откройте игру в свежей версии Chrome или Safari.', failed: 'Лабиринт не загрузился. Проверьте интернет.',
    gravity: 'Гравитация', unit: 'м/с²', ratio: '{x} от земной', earth: 'Как на Земле', locked: 'Откроется, когда соберёшь 12 звёзд. Сейчас: {n}.', depth: 'Глубина {n}', deepest: 'Рекорд глубины: {n}', stars: 'Звёзды: {n} из 3', pick: 'Выбор мира',
    hintTilt: 'Держи телефон как поднос и плавно наклоняй', hintStick: 'Веди пальцем: поле наклонится в ту же сторону', hintKeys: 'Наклоняй стрелками или тяни мышью', scan: 'Медленно поводи телефоном над столом', tap: 'Нажми на экран, чтобы поставить лабиринт',
    level: 'Сбросить наклон', levelDone: 'Теперь это положение считается ровным', gateOpen: 'Ключ у тебя, ворота открыты',
    pause: 'Пауза', paused: 'Пауза', resume: 'Продолжить', restart: 'Начать заново', worlds: 'Миры', control: 'Управление', byTilt: 'Наклон телефона', byStick: 'Палец', move: 'Переставить', bigger: 'Больше', smaller: 'Меньше', soundOn: 'Включить звук', soundOff: 'Выключить звук',
    win: 'Получилось!', time: 'Время', best: 'Лучшее', record: 'Новый рекорд', falls: 'Падения', next: 'Дальше: {w}', deeper: 'Глубже', again: 'Сыграть ещё раз', opened: 'Открыт Дальний космос', tells: 'Рассказывает Альбамэн',
    noCam: 'Камера не открылась, играем без неё', noTilt: 'Датчика наклона нет, веди пальцем', noTable: 'Режим стола не запустился на этом телефоне',
    w: {
      moon: ['Луна', 'Шар катится медленно. Собери звёзды и доберись до зелёного света.', 'Тот, кто на Земле весит 30\u00a0кг, на Луне увидит на весах около 5\u00a0кг.'],
      mercury: ['Меркурий', 'Осторожно, кратеры. Упадёшь — продолжишь с последней звезды.', 'Год на Меркурии длится всего 88 земных суток. Это самая маленькая планета и самая близкая к Солнцу.'],
      mars: ['Марс', 'Выход закрыт. Сначала найди ключ.', 'Самый высокий вулкан Солнечной системы стоит на Марсе: Олимп примерно в 2,5 раза выше Эвереста.'],
      uranus: ['Уран', 'Под шаром скользкий лёд. Тормози заранее.', 'Уран вращается лёжа на боку: его ось наклонена примерно на 98 градусов.'],
      venus: ['Венера', 'Пламя то горит, то гаснет. Дождись, пока погаснет, и проезжай.', 'Венера — самая горячая планета. На её поверхности около 465\u00a0°C, при такой жаре плавится свинец.'],
      saturn: ['Сатурн', 'Въезжай в одно кольцо — выедешь из другого.', 'Кольца Сатурна состоят из миллиардов кусков льда и камня: одни как пылинки, другие размером с дом.'],
      neptune: ['Нептун', 'Ветер толкает шар назад. Наклоняй сильнее.', 'На Нептуне самые быстрые ветры в Солнечной системе: больше 2000\u00a0км/ч.'],
      jupiter: ['Юпитер', 'Шар сильно разгоняется. Найди ключ и не попади в глаз бури.', 'Большое красное пятно — буря больше Земли, и бушует она не меньше 150 лет.'],
      deep: ['Дальний космос', 'На каждой глубине новый лабиринт. Как далеко ты зайдёшь?', '']
    }
  },
  ar: {
    title: 'متاهة الواقع المعزز', rest: 'القمر مفتوح للجميع. أما بقية العوالم والفضاء العميق فتُفتح بحساب Alba Space مجاني.', games: 'الألعاب', gamesUrl: '/ar/games.html', camera: 'العب بالكاميرا', table: 'ضعها على الطاولة', plain: 'العب بدون كاميرا', play: 'العب', onPhone: 'على الهاتف يمكنك اللعب بالإمالة وبالكاميرا.', loading: 'جارٍ التحميل…', retry: 'حاول مرة أخرى', noGL: 'لا يعمل العرض ثلاثي الأبعاد في هذا المتصفح', noGLText: 'افتح اللعبة في إصدار حديث من Chrome أو Safari.', failed: 'لم يتم تحميل المتاهة. تحقق من اتصال الإنترنت.',
    gravity: 'الجاذبية', unit: 'م/ث²', ratio: '{x} من جاذبية الأرض', earth: 'مثل الأرض', locked: 'يُفتح عندما تجمع 12 نجمة. لديك الآن {n}.', depth: 'العمق {n}', deepest: 'أعمق نقطة: {n}', stars: '{n} من 3 نجوم', pick: 'اختر عالماً',
    hintTilt: 'أمسك الهاتف كالصينية وأمِله برفق', hintStick: 'اسحب بإصبعك لتميل اللوحة في الاتجاه نفسه', hintKeys: 'أمِل اللوحة بالأسهم أو بالسحب بالفأرة', scan: 'حرّك الهاتف ببطء فوق الطاولة', tap: 'المس الشاشة لوضع المتاهة',
    level: 'إعادة ضبط الميل', levelDone: 'أصبحت وضعية الهاتف الحالية هي المستوية', gateOpen: 'المفتاح معك والبوابة مفتوحة',
    pause: 'إيقاف مؤقت', paused: 'استراحة', resume: 'متابعة', restart: 'ابدأ من جديد', worlds: 'العوالم', control: 'التحكم', byTilt: 'إمالة الهاتف', byStick: 'بالإصبع', move: 'تغيير المكان', bigger: 'أكبر', smaller: 'أصغر', soundOn: 'تشغيل الصوت', soundOff: 'إيقاف الصوت',
    win: 'أحسنت!', time: 'الوقت', best: 'الأفضل', record: 'رقم قياسي جديد', falls: 'السقوط', next: 'التالي: {w}', deeper: 'إلى الأعمق', again: 'العب مرة أخرى', opened: 'فُتح الفضاء العميق', tells: 'ألبامين يخبرك',
    noCam: 'لم تفتح الكاميرا، نكمل بدونها', noTilt: 'لا يوجد مستشعر ميل، اسحب بإصبعك', noTable: 'لم يعمل وضع الطاولة على هذا الهاتف',
    w: {
      moon: ['القمر', 'تتدحرج الكرة ببطء. اجمع النجوم وصل إلى الضوء الأخضر.', 'من يزن 30 كغ على الأرض يقرأ نحو 5 كغ على ميزان فوق القمر.'],
      mercury: ['عطارد', 'احذر الفوهات. إذا سقطت تكمل من آخر نجمة.', 'السنة على عطارد 88 يوماً أرضياً فقط. وهو أصغر الكواكب وأقربها إلى الشمس.'],
      mars: ['المريخ', 'المخرج مقفل. ابحث عن المفتاح أولاً.', 'أعلى بركان في النظام الشمسي على المريخ: أوليمبوس مونس، أعلى من إيفرست بنحو 2.5 مرة.'],
      uranus: ['أورانوس', 'الأرض جليد زلق. أبطئ مبكراً.', 'يدور أورانوس مستلقياً على جانبه: محوره مائل بنحو 98 درجة.'],
      venus: ['الزهرة', 'اللهب يشتعل وينطفئ. انتظر حتى ينطفئ ثم اعبر.', 'الزهرة أشد الكواكب حرارة. حرارة سطحها نحو 465 درجة مئوية، وهي تكفي لصهر الرصاص.'],
      saturn: ['زحل', 'ادخل من حلقة واخرج من الأخرى.', 'حلقات زحل مليارات القطع من الجليد والصخر، بعضها كالغبار وبعضها بحجم منزل.'],
      neptune: ['نبتون', 'الريح تدفع الكرة إلى الخلف. أمِل اللوحة أكثر.', 'على نبتون أسرع رياح في النظام الشمسي: أكثر من 2000 كم في الساعة.'],
      jupiter: ['المشتري', 'تتسارع الكرة كثيراً. ابحث عن المفتاح وابتعد عن عين العاصفة.', 'البقعة الحمراء العظيمة عاصفة أكبر من الأرض، ومستمرة منذ 150 عاماً على الأقل.'],
      deep: ['الفضاء العميق', 'متاهة جديدة في كل عمق. إلى أي مدى ستصل؟', '']
    }
  }
};
export const LANG = T[document.documentElement.lang.slice(0, 2)] ? document.documentElement.lang.slice(0, 2) : 'tr';
export const t = (k, v) => { let s = T[LANG][k]; if (v) for (const q in v) s = s.replace(`{${q}}`, v[q]); return s; };
export const world = id => T[LANG].w[id];
const comma = LANG === 'tr' || LANG === 'ru';
export const num = (x, d = 1) => { const s = x.toFixed(d); return comma ? s.replace('.', ',') : s; };
