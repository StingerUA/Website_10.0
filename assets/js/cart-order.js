/* Cart -> WhatsApp. If the cart has something we open on an account (models, book PDF, games), the order is also saved
 * for the administrator (/admin/, "Заявки") and the message carries the account and the order number. */
(() => {
  'use strict';
  const buttons = document.querySelectorAll('#whatsappBtn, .checkout-btn');      // payment is arranged in WhatsApp
  if (!buttons.length || !window.AlbaAccess) return;
  const lang = AlbaAccess.lang();
  const T = {
    tr: { hi: 'Merhaba, sepetimdeki ürünler:', total: 'Toplam', empty: 'Sepetiniz boş.', title: 'Hesabınıza giriş yapın', text: 'Satın aldığınız modelleri ve dijital kitabı hesabınıza açıyoruz. Giriş yaparsanız siparişiniz bize hesabınızla gelir.', skip: 'Giriş yapmadan devam et' },
    en: { hi: 'Hello, the items in my cart:', total: 'Total', empty: 'Your cart is empty.', title: 'Sign in to your account', text: 'We open the models and the digital book on your account. If you sign in, your order reaches us together with your account.', skip: 'Continue without signing in' },
    ru: { hi: 'Здравствуйте, товары в моей корзине:', total: 'Итого', empty: 'Корзина пуста.', title: 'Войдите в аккаунт', text: 'Купленные модели и электронную книгу мы открываем на вашем аккаунте. Если войти, заказ придёт к нам сразу вместе с аккаунтом.', skip: 'Продолжить без входа' },
    ar: { hi: 'مرحبًا، هذه منتجات سلتي:', total: 'الإجمالي', empty: 'سلتك فارغة.', title: 'سجّل الدخول إلى حسابك', text: 'نفتح النماذج والكتاب الرقمي في حسابك. إذا سجّلت الدخول يصلنا طلبك مع حسابك.', skip: 'المتابعة دون تسجيل الدخول' }
  }[lang];
  const code = id => /^(atlas|game|app|book)-/.test(id) ? id : id === 'albamenvelara-pdf' ? 'book-' + (lang === 'ar' ? 'en' : lang) : '';

  const send = async event => {
    event.preventDefault(); event.stopImmediatePropagation();
    const cart = window.cartManager ? cartManager.load() : [];
    if (!cart.length) { alert(T.empty); return; }
    const digital = [...new Set(cart.map(item => code(String(item.id || ''))).filter(Boolean))];
    let total = 0;
    const lines = [T.hi, ...cart.map(item => {
      const sum = (Number(item.price) || 0) * (Number(item.qty) || 0), more = [item.color, item.size].filter(Boolean).join(' / ');
      total += sum;
      return `- ${item.name}${more ? ` (${more})` : ''} x${item.qty}: TL${sum.toFixed(2)}`;
    }), `${T.total}: TL${total.toFixed(2)}`];
    if (digital.length) {
      const s = await AlbaAccess.state(true);
      if (s && !s.authenticated) {
        await AlbaAccess.ask({ lang, title: T.title, text: T.text, main: AlbaAccess.texts[lang].loginBtn, later: T.skip, onMain: () => AlbaAccess.login(),
          check: async () => { const n = await AlbaAccess.state(true); return !!(n && n.authenticated); } });
      }
    }
    await AlbaAccess.order(digital, { lines, total, lang });
  };
  buttons.forEach(button => button.addEventListener('click', send, true));
})();
