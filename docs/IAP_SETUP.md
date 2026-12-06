# Zing — Apple & Google IAP Kurulum Rehberi

Bundle / Package ID: `com.eyvazco.zing`

## Ürün listesi (aynı ID’leri her iki mağazaya gir)

| Product ID | Coin | Fiyat (USD) | Tip |
|---|---|---|---|
| `com.eyvazco.zing.coins.100` | 100 | $0.99 | Consumable |
| `com.eyvazco.zing.coins.350` | 350 | $2.99 | Consumable |
| `com.eyvazco.zing.coins.800` | 800 | $6.99 | Consumable |
| `com.eyvazco.zing.coins.2000` | 2000 | $14.99 | Consumable |

> Hepsi **Consumable** (tüketilebilir). Coin tekrar alınabilir; Non-Consumable / Subscription seçme.

---

## 1) Apple — App Store Connect

1. [App Store Connect](https://appstoreconnect.apple.com) → **My Apps** → **Zing** (yoksa yeni app: Bundle ID `com.eyvazco.zing`).
2. Sol menü → **Monetization** → **In-App Purchases** → **Create**.
3. Her paket için:
   - **Type:** Consumable
   - **Reference Name:** örn. `Zing Coins 100`
   - **Product ID:** tam olarak `com.eyvazco.zing.coins.100` (kopyala-yapıştır, değiştirme)
   - **Price:** USD **0.99** (Price Tier / Price Schedule’dan seç)
   - **Localization (en_US):**
     - Display Name: `100 Coins`
     - Description: `100 Zing coins for video chat and filters`
   - İsteğe bağlı TR localization: `100 Jeton` / `Video sohbet ve filtreler için 100 Zing jetonu`
4. Aynı adımları diğer 3 ürün için tekrarla:

| Reference Name | Product ID | Price | Display Name |
|---|---|---|---|
| Zing Coins 100 | `com.eyvazco.zing.coins.100` | $0.99 | 100 Coins |
| Zing Coins 350 | `com.eyvazco.zing.coins.350` | $2.99 | 350 Coins |
| Zing Coins 800 | `com.eyvazco.zing.coins.800` | $6.99 | 800 Coins |
| Zing Coins 2000 | `com.eyvazco.zing.coins.2000` | $14.99 | 2000 Coins |

5. Her ürünü **Submit for Review** / app sürümüyle birlikte gönder (Paid Apps Agreement + Banking + Tax bilgileri tamamlanmış olmalı).
6. Sandbox test: **Users and Access** → **Sandbox** → **Testers** → test Apple ID ekle.

### Apple’da ayrıca
- **Agreements, Tax, and Banking** → Paid Applications sözleşmesi Active olmalı.
- App’in **Capabilities** içinde In-App Purchase açık (Xcode / Apple Developer).

---

## 2) Google — Play Console

1. [Google Play Console](https://play.google.com/console) → **Zing** (`com.eyvazco.zing`).
2. **Monetize with Play** → **Products** → **In-app products** → **Create product**.
3. Her paket için:
   - **Product ID:** `com.eyvazco.zing.coins.100` (oluşturulunca değiştirilemez)
   - **Name:** `100 Coins`
   - **Description:** `100 Zing coins for video chat and filters`
   - **Product type / Status:** Managed product (one-time) — **Consumable** olarak uygulamada handle edilecek
   - **Default price:** USD **0.99** (veya TRY karşılığı; Play otomatik çevirir)
   - **Activate** et
4. Diğer ürünler:

| Product ID | Name | Default price |
|---|---|---|
| `com.eyvazco.zing.coins.100` | 100 Coins | $0.99 |
| `com.eyvazco.zing.coins.350` | 350 Coins | $2.99 |
| `com.eyvazco.zing.coins.800` | 800 Coins | $6.99 |
| `com.eyvazco.zing.coins.2000` | 2000 Coins | $14.99 |

5. **License testing:** Setup → License testing → Gmail hesaplarını ekle (ücretsiz test satın alımı).
6. Merchant hesabı (Payments profile) bağlı olmalı.

---

## 3) Uygulama tarafı (referans)

Kod kataloğu: `constants/shop.ts`

```
com.eyvazco.zing.coins.100  → 100  → $0.99
com.eyvazco.zing.coins.350  → 350  → $2.99
com.eyvazco.zing.coins.800  → 800  → $6.99
com.eyvazco.zing.coins.2000 → 2000 → $14.99
```

Şu an shop ekranı demo purchase (`coins.purchasePack`) kullanıyor. Gerçek StoreKit / Play Billing bağlandığında `storeProductId` alanları birebir bu ID’lerle eşleşmeli.

---

## 4) Kontrol listesi

- [ ] Apple Paid Apps Agreement Active
- [ ] 4× Consumable IAP App Store Connect’te
- [ ] 4× In-app product Play Console’da Active
- [ ] Sandbox / License test hesapları
- [ ] Product ID’ler `constants/shop.ts` ile birebir aynı
