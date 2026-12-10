/* Scripted sample calls for live stage & no-mic demos. They run through the exact same detector as live speech. */
(function (root) {
  "use strict";
  root.RukoDemo = {
    digital: {
      key: "demoDigital",
      callerNumber: "+91 89204 71832",
      callerLabel: "Unknown Number (New SIM)",
      channel: "Mobile Call",
      truecallerStatus: "Unknown · 0 spam reports (Fresh SIM)",
      city: "Delhi NCR",
      text:
        "Hello, main Mumbai Police cyber crime se Inspector Rathore bol raha hoon. " +
        "Aapke Aadhaar se juda ek case darj hua hai. " +
        "Aapke naam par warrant nikla hai. Aap abhi se digital arrest mein hain. " +
        "Kisi ko mat batana aur video call par rahiye. " +
        "Case band karne ke liye abhi paise transfer kijiye."
    },
    bank: {
      key: "demoBank",
      callerNumber: "+91 93118 40219",
      callerLabel: "Customer Care (Spoofed)",
      channel: "Mobile Call",
      truecallerStatus: "Labeled 'Bank Care' (Spoofed ID)",
      city: "Mumbai",
      text:
        "Namaste sir, main SBI bank customer care se bol raha hoon. " +
        "Aapka KYC expire ho gaya hai. Aapka account block ho jayega. " +
        "Abhi aapke phone par ek code aaya hai, apna OTP bataiye."
    },
    voiceclone: {
      key: "demoClone",
      callerNumber: "+91 70421 98310",
      callerLabel: "Unknown (Voice-Clone Emergency)",
      channel: "Mobile Call",
      truecallerStatus: "Unknown · No reports yet",
      city: "Bengaluru",
      text:
        "Papa main bol raha hoon, mera naya number hai, phone toot gaya. " +
        "Abhi mera accident ho gaya hai, main hospital mein hoon. " +
        "Kisi ko mat batana, operation ke liye abhi 50 hazar paise bhej do."
    },
    whatsapp: {
      key: "demoWhatsapp",
      callerNumber: "+855 96 441 209",
      callerLabel: "WhatsApp Video · Unknown Foreign",
      channel: "WhatsApp Video Call",
      truecallerStatus: "Blind — Truecaller cannot screen WhatsApp",
      city: "Hyderabad",
      text:
        "Main FedEx courier customs officer bol raha hoon. " +
        "Aapke naam ka parcel pakda gaya hai jisme drugs hain. " +
        "Aapke khilaf FIR darj hogi, clearance ke liye abhi QR code scan karo aur paise transfer kijiye."
    },
    safe: {
      key: "demoSafe",
      callerNumber: "+91 98100 12345",
      callerLabel: "Maa (Saved Family)",
      channel: "Mobile Call",
      truecallerStatus: "Saved Contact",
      city: "Jaipur",
      text:
        "Hello beta, main bol rahi hoon. Aaj shaam ko ghar aa jaana, " +
        "tumhare liye aloo ke parathe bana rahi hoon. " +
        "Aur haan, dawai leni mat bhoolna, doctor ne subah shaam bola hai."
    }
  };
})(window);
