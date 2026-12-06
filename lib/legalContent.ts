import type { AppLanguage } from '@/lib/i18n/types';

export type LegalDocId = 'terms' | 'privacy' | 'community';

type LegalSection = { heading: string; body: string };
type LegalDoc = { title: string; updated: string; sections: LegalSection[] };

const tr: Record<LegalDocId, LegalDoc> = {
  terms: {
    title: 'Kullanım Koşulları',
    updated: 'Son güncelleme: 6 Aralık 2026 · Geçerli sürüm v1.0',
    sections: [
      {
        heading: '1. Taraflar ve kabul',
        body: 'Bu Kullanım Koşulları (“Koşullar”), Zing mobil uygulamasını ve bağlı hizmetleri (“Hizmet”) sunan işletme ile Hizmet’e erişen veya kullanan gerçek kişi (“Kullanıcı”, “sen”) arasındadır. Uygulamayı indirerek, hesap oluşturarak, giriş yaparak veya Hizmet’i başka şekilde kullanarak bu Koşulları okuduğunu, anladığını ve bağlayıcı şekilde kabul ettiğini beyan edersin. Koşulları kabul etmiyorsan Hizmet’i kullanmamalısın.',
      },
      {
        heading: '2. Hizmetin tanımı',
        body: 'Zing; 18 yaşını doldurmuş kullanıcılar arasında rastgele veya filtreli video eşleşme, sesli/görüntülü görüşme, metin ve görsel mesajlaşma, arkadaşlık istekleri, profil yönetimi ve uygulama içi coin ekonomisi gibi özellikler sunabilir. Özellikler bölgesel olarak değişebilir, önizleme veya beta olarak sunulabilir veya makul bildirimle değiştirilebilir, askıya alınabilir ya da sonlandırılabilir.',
      },
      {
        heading: '3. Yaş ve ehliyet',
        body: 'Hizmet yalnızca 18 yaşını doldurmuş kişilere açıktır. Hesap açarak 18 yaşında veya daha büyük olduğunu, doğru bilgi verdiğini ve bulunduğun yerde bu Hizmet’i kullanmaya yasal olarak yetkili olduğunu garanti edersin. Yaşını veya kimliğini yanlış beyan etmek hesabın derhal kapatılması ve ilgili yasal mercilere bildirim sebebidir. Ebeveyn veya vasi, reşit olmayanların Hizmet’e erişiminden sorumludur; reşit olmayan kullanım tespit edilirse hesap silinir.',
      },
      {
        heading: '4. Hesap, güvenlik ve kimlik bilgileri',
        body: 'Hesabını korumak senin sorumluluğundadır: şifrelerini gizli tut, cihazını kilitle, şüpheli erişimi hemen bildir. Hesabın üzerinden yapılan işlemler aksi ispat edilene kadar sana ait sayılır. Google veya benzeri üçüncü taraf giriş yöntemlerini kullanıyorsan, o sağlayıcının şartları da geçerli olur. Bir hesabı başkasına satmak, kiralamak, paylaşmak veya otomatik botlarla yönetmek yasaktır.',
      },
      {
        heading: '5. Kabul edilebilir kullanım',
        body: 'Hizmet’i yalnızca hukuka, ahlaka ve bu Koşullara uygun kullanabilirsin. Özellikle şunlar yasaktır: (a) taciz, tehdit, stalking, zorbalık; (b) nefret söylemi, ayrımcılık, aşırılık yanlılığı; (c) cinsel içerik, çıplaklık, cinsel imalı davranış veya reşit olmayanlara yönelik herhangi bir içerik; (d) şiddet, silah, uyuşturucu veya yasa dışı faaliyet teşviki; (e) dolandırıcılık, phishing, spam, zincir mesaj; (f) başkasının kişisel verisini izinsiz kaydetme, paylaşma veya doxxing; (g) tersine mühendislik, zararlı yazılım, güvenlik açıklarını istismar; (h) sahte profil, kimlik taklidi; (i) ticari reklam veya izinsiz tanıtım. İhlaller uyarı, özellik kısıtı, geçici veya kalıcı ban ve delillerin saklanması ile sonuçlanabilir.',
      },
      {
        heading: '6. Görüntülü görüşmeler ve güvenlik',
        body: 'Görüşmeler gerçek zamanlıdır ve varsayılan olarak Zing tarafından kaydedilmez; ancak güvenlik, yasal zorunluluk veya teknik hata ayıklama için sınırlı günlükler tutulabilir. Karşı tarafın davranışından Zing sorumlu değildir. Rahatsız edici durumlarda derhal görüşmeyi bitir, engelle ve bildir. Kamera ve mikrofon izinlerini istediğin zaman cihaz ayarlarından kapatabilirsin. Canlı yayında kıyafetli olman ve yerel kamu düzeni kurallarına uyman gerekir.',
      },
      {
        heading: '7. Coinler, filtreler ve satın alımlar',
        body: 'Coinler uygulama içi dijital birimlerdir; filtreli eşleşme gibi özelliklerde kullanılabilir. Filtreli aramalarda bakiye üzerinden sabit ücret (ör. 10 coin) düşülebilir. Coinler nakit değildir, faiz getirmez ve Hizmet dışında kullanılmaz. App Store / Google Play üzerinden yapılan satın alımlarda ilgili mağazanın iade politikaları geçerlidir; zorunlu yasal hakların saklıdır. Hile, chargeback kötüye kullanımı veya sistem açığı ile coin elde etmek yasaktır; bu durumda coinler sıfırlanabilir ve hesap kapatılabilir.',
      },
      {
        heading: '8. İçerik lisansı ve fikri mülkiyet',
        body: 'Zing markası, arayüzü, yazılımı ve içerikleri ilgili hak sahiplerine aittir. Profil fotoğrafı, mesaj ve benzeri içeriklerini yükleyerek; Hizmet’i işletmek, güvenlik sağlamak, yasal yükümlülükleri yerine getirmek ve özellikleri sunmak için dünya çapında, münhasır olmayan, telifsiz bir lisans vermiş olursun. Başkasının telif, marka veya kişilik haklarını ihlal eden içerik yükleyemezsin.',
      },
      {
        heading: '9. Moderasyon ve yaptırımlar',
        body: 'Raporları inceleyebilir, otomatik veya manuel moderasyon uygulayabilir, içeriği kaldırabilir, eşleşmeyi sonlandırabilir ve hesabı kısıtlayabilir veya kapatabiliriz. Kararlar risk, delil ve tekrar eden ihlallere göre alınır. Ağır veya yasa dışı şüpheli durumlarda yetkili mercilerle işbirliği yapılabilir. Ban kararına itiraz için destek kanallarından yazabilirsin; yanıt garantisi veya belirli süre taahhüdü yoktur.',
      },
      {
        heading: '10. Hizmet kesintileri ve değişiklikler',
        body: 'Bakım, arıza, üçüncü taraf kesintisi veya mücbir sebep nedeniyle Hizmet kesintiye uğrayabilir. Zing, kesintisiz veya hatasız hizmet taahhüt etmez. Özellikleri değiştirme, ücretlendirme modelini güncelleme veya Hizmet’i sonlandırma hakkını saklı tutarız. Mümkün olduğunda önemli değişiklikler uygulama içinde duyurulur.',
      },
      {
        heading: '11. Sorumluluğun sınırlandırılması',
        body: 'Kanunen izin verilen azami ölçüde Zing; kullanıcı davranışları, kayıp veri, kaçırılan fırsat, dolaylı zarar, kâr kaybı veya üçüncü taraf hizmetlerden doğan zararlardan sorumlu değildir. Zorunlu tüketici hakların saklıdır. Sorumluluğumuz, olaydan önceki 12 ayda Hizmet için ödediğin tutarla (varsa) sınırlı olabilir.',
      },
      {
        heading: '12. Fesih',
        body: 'İstediğin zaman hesabını silerek Hizmet’i bırakabilirsin. Biz de Koşulların ihlali, yasal risk, uzun süreli hareketsizlik veya Hizmet’in sona ermesi halinde hesabı askıya alabilir veya silebiliriz. Fesih sonrası bazı veriler yasal saklama süreleri boyunca tutulabilir.',
      },
      {
        heading: '13. Uygulanacak hukuk',
        body: 'Zorunlu tüketici koruma kuralları saklı kalmak kaydıyla, bu Koşullar Hizmet’in işletildiği yerin ilgili mevzuatına tabi olabilir. Uyuşmazlıklarda öncelikle dostane çözüm aranır.',
      },
      {
        heading: '14. İletişim',
        body: 'Koşullarla ilgili soruların için uygulama içi destek/ayarlar bölümünden veya yayınlanan destek e-posta adresinden bize ulaşabilirsin.',
      },
    ],
  },
  privacy: {
    title: 'Gizlilik Politikası',
    updated: 'Son güncelleme: 6 Aralık 2026 · Geçerli sürüm v1.0',
    sections: [
      {
        heading: '1. Bu politikanın amacı',
        body: 'Bu Gizlilik Politikası, Zing’in hangi kişisel verileri neden topladığını, nasıl işlediğini, kimlerle paylaşabileceğini ve haklarını nasıl kullanabileceğini açıklar. Hizmet’i kullanarak burada anlatılan işlemelere ilişkin bilgilendirildiğini kabul edersin. Ayrıntılı rıza gerektiren işlemlerde uygulama içinde ayrıca onay istenebilir.',
      },
      {
        heading: '2. Veri sorumlusu',
        body: 'Kişisel verilerin, Hizmet’i işleten kuruluş tarafından işlenir. Güncel iletişim bilgileri uygulama içi yasal/ayarlar bölümünde veya destek kanallarında yayınlanır.',
      },
      {
        heading: '3. Topladığımız veri kategorileri',
        body: 'Hesap verileri (e-posta, kimlik doğrulama sağlayıcı kimliği, şifre özetleri/oturum token’ları); profil verileri (görünen ad, doğum yılı/yaş doğrulama, cinsiyet, ülke, biyografi, ilgi alanları, profil fotoğrafı); kullanım verileri (eşleşme/filtre tercihleri, coin bakiyesi ve işlemleri, arkadaşlık istekleri, mesaj meta verileri, rapor/engelleme kayıtları); teknik veriler (cihaz türü, işletim sistemi, uygulama sürümü, IP/yaklaşık konum türevi, kilitlenme günlükleri); destek yazışmaları; yasal süreçler için gerekli ek kayıtlar.',
      },
      {
        heading: '4. Toplama yöntemleri',
        body: 'Veriler; doğrudan senden (kayıt, profil, mesaj), cihaz izinlerinden (kamera, mikrofon, fotoğraf galerisi), otomatik olarak (günlükler, analitik benzeri olaylar) ve kimlik sağlayıcılarından (ör. Google ile giriş) toplanabilir.',
      },
      {
        heading: '5. İşleme amaçları ve hukuki sebepler',
        body: 'Amaçlar: hesabı oluşturmak ve yönetmek; eşleşme ve görüşme özelliklerini sunmak; güvenlik, dolandırıcılık önleme ve moderasyon; müşteri desteği; ürün geliştirme ve hata ayıklama; yasal yükümlülükler; coin/satın alma işlemleri. Hukuki sebepler; sözleşmenin ifası, meşru menfaat (güvenlik ve iyileştirme), açık rıza (gerektiğinde) ve kanuni yükümlülük olabilir.',
      },
      {
        heading: '6. Görüntülü görüşme ve medya',
        body: 'Canlı görüntü/ses akışları eşleşen kullanıcılar arasında iletilir. Zing varsayılan olarak görüşmeleri kaydetmez veya saklamaz. Profil fotoğrafları ve sohbete yüklenen görseller sunucuda saklanır; bunları profilinden veya ilgili özelliklerden yönetebilir/silebilirsin (teknik gecikmeler saklı). Kamera/mikrofon erişimi cihaz izinlerine bağlıdır.',
      },
      {
        heading: '7. Paylaşım ve aktarım',
        body: 'Verilerini satmayız. Şu kategorilerle sınırlı paylaşım olabilir: bulut barındırma, veritabanı, kimlik doğrulama, analitik/kilitlenme, ödeme/mağaza altyapısı; yasal zorunluluk veya güvenlik tehdidine karşı yetkili merciler; kurumsal yeniden yapılanma halinde halef kuruluşlar. Yurt dışı aktarımda ilgili mevzuata uygun güvenceler (sözleşmesel maddeler vb.) aranır.',
      },
      {
        heading: '8. Saklama süreleri',
        body: 'Veriler, amacın gerektirdiği süre ve yasal zamanaşımı/saklama yükümlülükleri boyunca tutulur. Hesap silme talebinden sonra makul süre içinde silme veya anonimleştirme yapılır; yedeklerde kısa süreli kalıntılar olabilir. Rapor, ban ve mali kayıtlar daha uzun tutulabilir.',
      },
      {
        heading: '9. Güvenlik önlemleri',
        body: 'Erişim kontrolü, şifreleme (iletimde TLS gibi), günlükleme ve personel erişim sınırlaması gibi makul teknik/idari tedbirler uygularız. Hiçbir yöntem mutlak güvenlik sağlamaz; şüpheli erişimde bizi bilgilendirmen önemlidir.',
      },
      {
        heading: '10. Hakların',
        body: 'Uygulanabilir hukuka göre; erişim, düzeltme, silme, işlemeyi kısıtlama, itiraz, veri taşınabilirliği ve rızayı geri çekme haklarına sahip olabilirsin. Taleplerini destek üzerinden iletebilirsin. Kimlik doğrulaması istenebilir. Şikayetini ilgili veri koruma otoritesine iletme hakkın saklıdır.',
      },
      {
        heading: '11. Çocuklar',
        body: 'Hizmet 18 yaş altı için tasarlanmamıştır. Bilerek 18 yaş altından veri toplamayız; yanlışlıkla toplanırsa sileriz.',
      },
      {
        heading: '12. Politika değişiklikleri',
        body: 'Bu politikayı güncelleyebiliriz. Önemli değişikliklerde uygulama içi bildirim veya benzeri yöntemlerle bilgilendirme yapılır. Güncel metin ayarlar/yasal bölümünde yayınlanır.',
      },
    ],
  },
  community: {
    title: 'Topluluk Kuralları ve Güvenlik İlkeleri',
    updated: 'Son güncelleme: 6 Aralık 2026 · Geçerli sürüm v1.0',
    sections: [
      {
        heading: '1. Amacımız',
        body: 'Zing, yetişkinlerin yeni insanlarla güvenli ve saygılı şekilde tanışması içindir. Bu kurallar; herkesin kendini güvende hissetmesi, yasa dışı ve zararlı davranışların engellenmesi ve adil moderasyon için vardır. Kuralları kabul ederek topluluğun bir parçası olursun.',
      },
      {
        heading: '2. Saygı ve nezaket',
        body: 'Hakaret, aşağılama, alay, tehdit, şantaj, ısrarlı rahatsız etme ve nefret içeren ifadeler yasaktır. Görünüş, cinsiyet, dil, din, etnik köken, engellilik, cinsel yönelim veya benzeri özelliklere yönelik saldırılar kabul edilmez. “Şakaydı” savunması ihlali ortadan kaldırmaz.',
      },
      {
        heading: '3. Cinsel içerik ve çıplaklık',
        body: 'Görüntülü görüşmede ve profillerde cinsel içerik, çıplaklık, iç çamaşırıyla tahrik edici davranış, cinsel imalı jestler veya pornografik materyal yasaktır. Karşı taraf istemese bile bu tür içerik göstermek ciddi ihlaldir ve kalıcı ban sebebidir.',
      },
      {
        heading: '4. Reşit olmayanlar',
        body: '18 yaş altı kişiler Hizmet’te yer alamaz. Reşit olmayanlara yönelik herhangi bir cinsel ima, talep veya içerik sıfır toleransla karşılanır ve yasal mercilere bildirilebilir.',
      },
      {
        heading: '5. Şiddet, yasa dışılık ve tehlikeli davranış',
        body: 'Şiddet tehdidi, silah gösterme, hayvanlara zarar, yasa dışı madde ticareti, terör propagandası ve kendine/başkalarına zarar teşviki yasaktır. Tehlikeli “challenge” veya suç işlemeye teşvik kabul edilmez.',
      },
      {
        heading: '6. Dolandırıcılık ve spam',
        body: 'Para, kripto, yatırım, sahte hediye, romance scam, kimlik avı linkleri, zincir mesaj ve izinsiz reklam yasaktır. Kişisel banka/cüzdan bilgisi isteme veya paylaşma konusunda temkinli ol; şüpheliyse bildir.',
      },
      {
        heading: '7. Gizlilik ve kayıt',
        body: 'Karşı tarafın izni olmadan ekran kaydı almak, yayınlamak veya kişisel bilgilerini (adres, telefon, sosyal hesap, işyeri vb.) ifşa etmek yasaktır. Başkasının fotoğrafını sahte profil için kullanmak da yasaktır.',
      },
      {
        heading: '8. Kimlik ve hesap dürüstlüğü',
        body: 'Başkasını taklit etme, ünlü/ kurum taklidi, toplu sahte hesap ve bot kullanımı yasaktır. Ban yedikten sonra yeni hesapla dönmek (ban evasion) ek yaptırım sebebidir.',
      },
      {
        heading: '9. Bildir, engelle, uzaklaş',
        body: 'Rahatsız edici bir durumla karşılaşırsan: görüşmeyi bitir, engelle, raporla. Acil tehlikede yerel acil numaraları kullan. Raporlar mümkün olduğunca incelenir; her rapora özel yanıt verilmeyebilir.',
      },
      {
        heading: '10. Yaptırımlar',
        body: 'İhlalin ağırlığına göre: uyarı, özellik kısıtı, geçici uzaklaştırma, kalıcı ban, coin iptali ve yasal bildirim uygulanabilir. Tekrarlayan küçük ihlaller birleşerek ağır yaptırıma dönüşebilir. Moderasyon kararları Hizmet’in güvenliği için nihai olarak uygulanır; iyi niyetli itirazlar destek üzerinden iletilebilir.',
      },
      {
        heading: '11. İyi niyetli kullanım önerileri',
        body: 'Net bir profil fotoğrafı kullan, kibar ol, hayır dendiğinde ısrar etme, kişisel bilgilerini erken paylaşma, tanımadığın kişilerle uygulama dışı buluşmalarda ekstra dikkatli ol.',
      },
    ],
  },
};

const en: Record<LegalDocId, LegalDoc> = {
  terms: {
    title: 'Terms of Service',
    updated: 'Last updated: December 6, 2026 · Version v1.0',
    sections: [
      {
        heading: '1. Agreement',
        body: 'These Terms of Service (“Terms”) govern your access to and use of the Zing app and related services (“Service”). By creating an account, signing in, or using the Service, you agree to these Terms. If you do not agree, do not use the Service.',
      },
      {
        heading: '2. The Service',
        body: 'Zing provides adult (18+) random or filtered video matching, messaging, friendships, profiles, and an in-app coin economy. Features may vary by region, change, or be discontinued with reasonable notice where practicable.',
      },
      {
        heading: '3. Eligibility',
        body: 'You must be at least 18 years old. You represent that the information you provide is accurate. Underage use is prohibited and results in account removal and may be reported where required by law.',
      },
      {
        heading: '4. Accounts',
        body: 'You are responsible for safeguarding your credentials and for activity on your account. Selling, sharing, or automating accounts is forbidden. Third-party sign-in (e.g., Google) is also subject to that provider’s terms.',
      },
      {
        heading: '5. Acceptable use',
        body: 'No harassment, hate, nudity/sexual content, illegal activity, scams, spam, doxxing, impersonation, malware, or unauthorized commercial advertising. Violations may lead to warnings, limits, or permanent bans.',
      },
      {
        heading: '6. Calls & safety',
        body: 'Calls are real-time and not recorded by default. Zing is not responsible for other users’ conduct. End, block, and report unsafe behavior. Stay clothed on camera and follow local laws.',
      },
      {
        heading: '7. Coins & purchases',
        body: 'Coins are digital units used for features such as filtered matching (e.g., a flat fee per filtered search). Coins have no cash value. Store refunds follow Apple/Google policies and mandatory law. Fraudulent acquisition of coins may void balances and accounts.',
      },
      {
        heading: '8. Intellectual property',
        body: 'Zing owns its brand, software, and UI. You grant Zing a license to host and process your uploaded content as needed to operate and secure the Service. Do not upload infringing content.',
      },
      {
        heading: '9. Moderation',
        body: 'We may review reports, remove content, end matches, and restrict or terminate accounts. Severe cases may be referred to authorities.',
      },
      {
        heading: '10. Availability',
        body: 'The Service may be interrupted for maintenance, outages, or force majeure. We do not guarantee uninterrupted or error-free operation.',
      },
      {
        heading: '11. Limitation of liability',
        body: 'To the maximum extent permitted by law, Zing is not liable for user conduct, indirect damages, or third-party services. Mandatory consumer rights remain unaffected.',
      },
      {
        heading: '12. Termination',
        body: 'You may delete your account. We may suspend or delete accounts for violations, legal risk, inactivity, or Service shutdown. Some records may be retained as required by law.',
      },
      {
        heading: '13. Contact',
        body: 'Contact support through in-app settings/legal channels for questions about these Terms.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Last updated: December 6, 2026 · Version v1.0',
    sections: [
      {
        heading: '1. Scope',
        body: 'This Privacy Policy explains what personal data Zing collects, why, how it is shared, and your rights.',
      },
      {
        heading: '2. Data we collect',
        body: 'Account data; profile data; usage/match/coin/report data; device and technical logs; support messages; and data from identity providers when you use social sign-in.',
      },
      {
        heading: '3. Purposes',
        body: 'Provide matching and messaging; secure and moderate the community; support; improve the product; process coin purchases; and comply with law.',
      },
      {
        heading: '4. Video & media',
        body: 'Live video/audio is transmitted between matched users and is not recorded by default. Profile photos and chat images are stored to provide those features.',
      },
      {
        heading: '5. Sharing',
        body: 'We do not sell personal data. We may share with infrastructure processors, app stores/payment providers, and authorities when legally required or needed for safety.',
      },
      {
        heading: '6. Retention & security',
        body: 'We retain data as needed for the purposes above and legal requirements, and apply reasonable security measures. No system is perfectly secure.',
      },
      {
        heading: '7. Your rights',
        body: 'Depending on your region, you may request access, correction, deletion, restriction, objection, or portability, and withdraw consent where processing is consent-based.',
      },
      {
        heading: '8. Children',
        body: 'Zing is not for anyone under 18. We delete underage data when discovered.',
      },
      {
        heading: '9. Changes',
        body: 'We may update this Policy and will surface material changes in-app where appropriate.',
      },
    ],
  },
  community: {
    title: 'Community Guidelines',
    updated: 'Last updated: December 6, 2026 · Version v1.0',
    sections: [
      {
        heading: '1. Respect',
        body: 'Treat others with respect. Harassment, hate, threats, and bullying are banned.',
      },
      {
        heading: '2. No sexual content',
        body: 'No nudity, sexual acts, or pornographic behavior on camera or in profiles.',
      },
      {
        heading: '3. Adults only',
        body: 'No minors. Any sexual content involving minors is zero-tolerance and may be reported to authorities.',
      },
      {
        heading: '4. No scams or spam',
        body: 'No phishing, investment scams, spam, or unsolicited ads.',
      },
      {
        heading: '5. Privacy',
        body: 'Do not record or publish others without consent. No doxxing or impersonation.',
      },
      {
        heading: '6. Report & block',
        body: 'End unsafe calls, block, and report. Enforcement may include warnings up to permanent bans.',
      },
    ],
  },
};

const ru: Record<LegalDocId, LegalDoc> = {
  terms: {
    title: 'Условия использования',
    updated: 'Обновлено: 6 декабря 2026 · Версия v1.0',
    sections: [
      {
        heading: '1. Соглашение',
        body: 'Эти Условия регулируют использование приложения Zing. Создавая аккаунт или входя в приложение, вы принимаете Условия.',
      },
      {
        heading: '2. Сервис',
        body: 'Zing предоставляет видео-матчинг 18+, сообщения, друзей, профили и внутриигровую валюту (coins). Функции могут меняться.',
      },
      {
        heading: '3. Возраст',
        body: 'Сервис только для лиц старше 18 лет. Несовершеннолетним вход запрещён.',
      },
      {
        heading: '4. Допустимое использование',
        body: 'Запрещены травли, ненависть, обнажённость, мошенничество, спам, doxxing и незаконная деятельность.',
      },
      {
        heading: '5. Монеты',
        body: 'Coins используются для функций (например, платный фильтр поиска). Это не деньги; возвраты регулируются правилами магазинов и законом.',
      },
      {
        heading: '6. Ответственность',
        body: 'Zing не отвечает за поведение других пользователей. В случае угрозы завершите звонок, заблокируйте и пожалуйтесь.',
      },
    ],
  },
  privacy: {
    title: 'Политика конфиденциальности',
    updated: 'Обновлено: 6 декабря 2026 · Версия v1.0',
    sections: [
      {
        heading: '1. Какие данные',
        body: 'Данные аккаунта, профиля, использования, устройства и поддержки.',
      },
      {
        heading: '2. Цели',
        body: 'Матчинг, безопасность, поддержка, улучшение продукта и соблюдение закона.',
      },
      {
        heading: '3. Видео',
        body: 'Прямые звонки по умолчанию не записываются. Фото профиля хранятся для работы сервиса.',
      },
      {
        heading: '4. Передача',
        body: 'Мы не продаём данные. Возможна передача инфраструктурным провайдерам и по закону.',
      },
      {
        heading: '5. Права',
        body: 'Вы можете запросить доступ, исправление или удаление данных через поддержку, в пределах применимого права.',
      },
    ],
  },
  community: {
    title: 'Правила сообщества',
    updated: 'Обновлено: 6 декабря 2026 · Версия v1.0',
    sections: [
      {
        heading: '1. Уважение',
        body: 'Оскорбления, угрозы и дискриминация запрещены.',
      },
      {
        heading: '2. Без сексуального контента',
        body: 'Обнажённость и сексуальное поведение в кадре запрещены.',
      },
      {
        heading: '3. Только 18+',
        body: 'Несовершеннолетние не допускаются.',
      },
      {
        heading: '4. Жалобы',
        body: 'Блокируйте и сообщайте о нарушениях. Возможны предупреждения и бан.',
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
