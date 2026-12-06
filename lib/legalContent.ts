import type { AppLanguage } from '@/lib/i18n/types';

export type LegalDocId = 'terms' | 'privacy' | 'community';

type LegalSection = { heading: string; body: string };
type LegalDoc = { title: string; updated: string; sections: LegalSection[] };

const tr: Record<LegalDocId, LegalDoc> = {
  terms: {
    title: 'Kullanım Koşulları',
    updated: 'Son güncelleme: 6 Aralık 2026',
    sections: [
      {
        heading: '1. Hizmet',
        body: 'Zing, 18 yaş üzeri kullanıcılar için rastgele video eşleşme, mesajlaşma ve arkadaşlık özelliklerini sunan bir uygulamadır. Hizmeti kullanarak bu koşulları kabul etmiş olursun.',
      },
      {
        heading: '2. Hesap ve yaş',
        body: 'Hesap oluşturmak için en az 18 yaşında olmalısın. Yanlış yaş veya kimlik bilgisi vermek hesabının kapatılmasına yol açabilir.',
      },
      {
        heading: '3. Kabul edilebilir kullanım',
        body: 'Taciz, nefret söylemi, çıplaklık/müstehcen içerik, yasa dışı faaliyet, spam, dolandırıcılık ve başkalarının gizliliğini ihlal etmek yasaktır. Kuralları çiğneyen hesaplar uyarı, kısıtlama veya kalıcı ban alabilir.',
      },
      {
        heading: '4. Coinler ve satın alımlar',
        body: 'Coinler uygulama içi özellikler için kullanılır. Satın alınan coinler iade edilmez; yasa veya mağaza politikalarının zorunlu kıldığı durumlar hariç.',
      },
      {
        heading: '5. Sorumluluk reddi',
        body: 'Zing, diğer kullanıcıların davranışlarından sorumlu değildir. Görüşmeleri kendi güvenliğin için yönet; şüpheli durumlarda bildir ve engelle.',
      },
      {
        heading: '6. Değişiklikler',
        body: 'Bu koşulları zaman zaman güncelleyebiliriz. Önemli değişikliklerde uygulama içinde bilgilendirme yapılır. Hizmeti kullanmaya devam etmek güncel koşulları kabul anlamına gelir.',
      },
    ],
  },
  privacy: {
    title: 'Gizlilik Politikası',
    updated: 'Son güncelleme: 6 Aralık 2026',
    sections: [
      {
        heading: '1. Topladığımız veriler',
        body: 'Hesap bilgileri (e-posta, ad), profil verileri (fotoğraf, yaş, ilgi alanları, ülke), kullanım verileri (eşleşmeler, mesaj meta verileri) ve teknik veriler (cihaz, oturum) toplanabilir.',
      },
      {
        heading: '2. Nasıl kullanırız',
        body: 'Veriler eşleştirme, güvenlik/moderasyon, destek, ürün iyileştirme ve yasal yükümlülükler için kullanılır. Video görüşmeleri varsayılan olarak kaydedilmez.',
      },
      {
        heading: '3. Paylaşım',
        body: 'Altyapı sağlayıcıları (ör. barındırma, kimlik doğrulama) dışında verilerini satmayız. Yasal zorunluluk veya güvenlik ihlali durumlarında sınırlı paylaşım olabilir.',
      },
      {
        heading: '4. Saklama ve güvenlik',
        body: 'Veriler hizmeti sunmak için gerekli süre boyunca saklanır. Makul teknik ve idari önlemler uygularız; hiçbir sistem %100 güvenli değildir.',
      },
      {
        heading: '5. Hakların',
        body: 'Profilini düzenleyebilir, hesabını silebilir veya destek üzerinden veri talebinde bulunabilirsin. Yerel yasaların tanıdığı ek haklar saklıdır.',
      },
    ],
  },
  community: {
    title: 'Topluluk Kuralları',
    updated: 'Son güncelleme: 6 Aralık 2026',
    sections: [
      {
        heading: '1. Saygı',
        body: 'Herkese saygılı davran. Hakaret, tehdit, ayrımcılık ve zorbalık yasaktır.',
      },
      {
        heading: '2. Güvenli içerik',
        body: 'Cinsel içerik, şiddet, yasa dışı maddeler ve tehlikeli davranışlar kabul edilmez. Kamera karşısında kıyafetli ol.',
      },
      {
        heading: '3. Gizlilik',
        body: 'Başkasının izni olmadan ekran kaydı alma, kişisel bilgilerini paylaşma veya doxxing yapma.',
      },
      {
        heading: '4. Bildir ve engelle',
        body: 'Rahatsız edici davranışları hemen bildir ve engelle. Moderasyon ekibi raporları inceler.',
      },
      {
        heading: '5. Yaptırımlar',
        body: 'İhlaller uyarı, geçici kısıtlama veya kalıcı ban ile sonuçlanabilir. Ağır ihlallerde yasal mercilere bildirim yapılabilir.',
      },
    ],
  },
};

const en: Record<LegalDocId, LegalDoc> = {
  terms: {
    title: 'Terms of Service',
    updated: 'Last updated: December 6, 2026',
    sections: [
      {
        heading: '1. The service',
        body: 'Zing is a random video matching, messaging, and friends app for adults 18+. By using Zing you agree to these terms.',
      },
      {
        heading: '2. Account & age',
        body: 'You must be at least 18 to create an account. Providing false age or identity information may result in account termination.',
      },
      {
        heading: '3. Acceptable use',
        body: 'Harassment, hate speech, nudity/sexual content, illegal activity, spam, scams, and privacy violations are prohibited. Violations may lead to warnings, limits, or permanent bans.',
      },
      {
        heading: '4. Coins & purchases',
        body: 'Coins unlock in-app features. Purchased coins are generally non-refundable except where required by law or store policy.',
      },
      {
        heading: '5. Disclaimer',
        body: 'Zing is not responsible for other users’ behavior. Stay safe in calls; report and block when needed.',
      },
      {
        heading: '6. Changes',
        body: 'We may update these terms. Continued use after notice means you accept the updated terms.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: December 6, 2026',
    sections: [
      {
        heading: '1. Data we collect',
        body: 'Account info (email, name), profile data (photo, age, interests, country), usage data (matches, message metadata), and technical data (device, session).',
      },
      {
        heading: '2. How we use it',
        body: 'We use data for matching, safety/moderation, support, product improvement, and legal compliance. Video calls are not recorded by default.',
      },
      {
        heading: '3. Sharing',
        body: 'We do not sell your data. Limited sharing may occur with infrastructure providers or when required for law or safety.',
      },
      {
        heading: '4. Retention & security',
        body: 'We keep data as needed to operate the service and apply reasonable safeguards. No system is perfectly secure.',
      },
      {
        heading: '5. Your rights',
        body: 'You can edit your profile, delete your account, or contact support about your data, subject to applicable law.',
      },
    ],
  },
  community: {
    title: 'Community Guidelines',
    updated: 'Last updated: December 6, 2026',
    sections: [
      {
        heading: '1. Respect',
        body: 'Treat everyone with respect. Insults, threats, discrimination, and bullying are not allowed.',
      },
      {
        heading: '2. Safe content',
        body: 'No sexual content, violence, illegal goods, or dangerous behavior. Stay clothed on camera.',
      },
      {
        heading: '3. Privacy',
        body: 'Do not record others without consent, share private info, or dox anyone.',
      },
      {
        heading: '4. Report & block',
        body: 'Report and block unsafe behavior. Our team reviews reports.',
      },
      {
        heading: '5. Enforcement',
        body: 'Violations may result in warnings, temporary limits, or permanent bans. Severe cases may be reported to authorities.',
      },
    ],
  },
};

const ru: Record<LegalDocId, LegalDoc> = {
  terms: {
    title: 'Условия использования',
    updated: 'Обновлено: 6 декабря 2026',
    sections: [
      {
        heading: '1. Сервис',
        body: 'Zing — приложение для случайных видеозвонков, сообщений и друзей для пользователей 18+. Используя сервис, вы принимаете эти условия.',
      },
      {
        heading: '2. Аккаунт и возраст',
        body: 'Для регистрации вам должно быть не менее 18 лет. Ложные данные могут привести к блокировке.',
      },
      {
        heading: '3. Допустимое использование',
        body: 'Запрещены травли, ненависть, обнажённость, незаконная деятельность, спам и мошенничество.',
      },
      {
        heading: '4. Монеты',
        body: 'Монеты используются для функций приложения. Покупки обычно не возвращаются, кроме случаев по закону.',
      },
      {
        heading: '5. Отказ от ответственности',
        body: 'Zing не отвечает за поведение других пользователей. Сообщайте о нарушениях и блокируйте.',
      },
      {
        heading: '6. Изменения',
        body: 'Условия могут обновляться. Продолжение использования означает согласие с новой версией.',
      },
    ],
  },
  privacy: {
    title: 'Политика конфиденциальности',
    updated: 'Обновлено: 6 декабря 2026',
    sections: [
      {
        heading: '1. Какие данные собираем',
        body: 'Данные аккаунта, профиля, использования и технические данные устройства.',
      },
      {
        heading: '2. Как используем',
        body: 'Для матчинга, модерации, поддержки и улучшения продукта. Видеозвонки по умолчанию не записываются.',
      },
      {
        heading: '3. Передача',
        body: 'Мы не продаём данные. Возможна ограниченная передача инфраструктурным провайдерам или по закону.',
      },
      {
        heading: '4. Хранение и безопасность',
        body: 'Данные хранятся столько, сколько нужно для работы сервиса, с разумными мерами защиты.',
      },
      {
        heading: '5. Ваши права',
        body: 'Вы можете редактировать профиль, удалить аккаунт или обратиться в поддержку по данным.',
      },
    ],
  },
  community: {
    title: 'Правила сообщества',
    updated: 'Обновлено: 6 декабря 2026',
    sections: [
      {
        heading: '1. Уважение',
        body: 'Относитесь друг к другу уважительно. Оскорбления и угрозы запрещены.',
      },
      {
        heading: '2. Безопасный контент',
        body: 'Без сексуального контента, насилия и опасного поведения. Оставайтесь одетыми в кадре.',
      },
      {
        heading: '3. Конфиденциальность',
        body: 'Не записывайте других без согласия и не распространяйте личные данные.',
      },
      {
        heading: '4. Жалоба и блок',
        body: 'Сообщайте о нарушениях и блокируйте. Команда проверяет жалобы.',
      },
      {
        heading: '5. Санкции',
        body: 'Нарушения могут привести к предупреждению, ограничению или бану.',
      },
    ],
  },
};

const BY_LANG: Record<AppLanguage, Record<LegalDocId, LegalDoc>> = { tr, en, ru };

export function getLegalDoc(lang: AppLanguage, id: LegalDocId): LegalDoc {
  return BY_LANG[lang]?.[id] ?? BY_LANG.en[id];
}

export function isLegalDocId(value: string): value is LegalDocId {
  return value === 'terms' || value === 'privacy' || value === 'community';
}
