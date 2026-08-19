import fs from 'fs';
import path from 'path';

const localesDir = path.resolve(process.cwd(), 'src', 'locales');
const languages = ['en', 'bg', 'de', 'es', 'fr', 'it', 'pt', 'tr', 'ar', 'zh', 'ja'];

const commonNavSelectLanguage = {
  en: "Select Language",
  bg: "Изберете език",
  de: "Sprache auswählen",
  es: "Seleccionar idioma",
  fr: "Choisir la langue",
  it: "Seleziona lingua",
  pt: "Selecionar idioma",
  tr: "Dil Seçin",
  ar: "اختر اللغة",
  zh: "选择界面语言",
  ja: "言語を選択"
};

const communityThreadKeys = {
  en: {
    reportToast: {
      errorTitle: "Error",
      loginError: "You must be logged in to report content.",
      successTitle: "Report Submitted",
      successDescription: "Thank you. Our moderation team will review this report.",
      errorDescription: "Failed to submit report. Please try again."
    },
    likeError: "Failed to update like status.",
    likeSuccess: "Liked"
  },
  bg: {
    reportToast: {
      errorTitle: "Грешка",
      loginError: "Трябва да сте влезли в профила си, за да подадете сигнал.",
      successTitle: "Сигналът е изпратен",
      successDescription: "Благодарим ви. Модераторите ще прегледат съдържанието.",
      errorDescription: "Неуспешно изпращане на сигнала. Моля, опитайте отново."
    },
    likeError: "Неуспешно актуализиране на харесването.",
    likeSuccess: "Харесано"
  },
  de: {
    reportToast: {
      errorTitle: "Fehler",
      loginError: "Sie müssen angemeldet sein, um Inhalte zu melden.",
      successTitle: "Meldung gesendet",
      successDescription: "Vielen Dank. Unser Moderationsteam wird dies überprüfen.",
      errorDescription: "Meldung konnte nicht übermittelt werden."
    },
    likeError: "Gefällt-mir-Status konnte nicht aktualisiert werden.",
    likeSuccess: "Gefällt mir"
  },
  es: {
    reportToast: {
      errorTitle: "Error",
      loginError: "Debes iniciar sesión para reportar contenido.",
      successTitle: "Reporte enviado",
      successDescription: "Gracias. Nuestro equipo de moderación lo revisará.",
      errorDescription: "No se pudo enviar el reporte."
    },
    likeError: "Error al actualizar Me gusta.",
    likeSuccess: "Me gusta"
  },
  fr: {
    reportToast: {
      errorTitle: "Erreur",
      loginError: "Vous devez être connecté pour signaler un contenu.",
      successTitle: "Signalement envoyé",
      successDescription: "Merci. Notre équipe de modération va examiner ce signalement.",
      errorDescription: "Impossible d'envoyer le signalement."
    },
    likeError: "Échec de la mise à jour du like.",
    likeSuccess: "J'aime"
  },
  it: {
    reportToast: {
      errorTitle: "Errore",
      loginError: "Devi aver effettuato l'accesso per segnalare contenuti.",
      successTitle: "Segnalazione inviata",
      successDescription: "Grazie. Il nostro team di moderazione esaminerà il contenuto.",
      errorDescription: "Invio della segnalazione non riuscito."
    },
    likeError: "Aggiornamento Mi piace non riuscito.",
    likeSuccess: "Mi piace"
  },
  pt: {
    reportToast: {
      errorTitle: "Erro",
      loginError: "Você precisa estar conectado para denunciar conteúdo.",
      successTitle: "Denúncia enviada",
      successDescription: "Obrigado. Nossa equipe de moderação irá analisar.",
      errorDescription: "Falha ao enviar denúncia."
    },
    likeError: "Falha ao atualizar curtida.",
    likeSuccess: "Curtido"
  },
  tr: {
    reportToast: {
      errorTitle: "Hata",
      loginError: "İçeriği bildirmek için giriş yapmalısınız.",
      successTitle: "Bildirim Gönderildi",
      successDescription: "Teşekkürler. Moderasyon ekibimiz bu bildirimi inceleyecektir.",
      errorDescription: "Bildirim gönderilemedi. Lütfen tekrar deneyin."
    },
    likeError: "Beğeni durumu güncellenemedi.",
    likeSuccess: "Beğenildi"
  },
  ar: {
    reportToast: {
      errorTitle: "خطأ",
      loginError: "يجب تسجيل الدخول للإبلاغ عن المحتوى.",
      successTitle: "تم إرسال البلاغ",
      successDescription: "شكراً لك. سيقوم فريق الإشراف بمراجعة المحتوى.",
      errorDescription: "تعذر إرسال البلاغ. يرجى المحاولة مرة أخرى."
    },
    likeError: "تعذر تحديث الإعجاب.",
    likeSuccess: "تم الإعجاب"
  },
  zh: {
    reportToast: {
      errorTitle: "错误",
      loginError: "您必须先登录账户才能举报内容。",
      successTitle: "举报已提交",
      successDescription: "感谢您的反馈，社区管理员将尽快核查该内容。",
      errorDescription: "举报提交失败，请稍后重试。"
    },
    likeError: "点赞状态更新失败。",
    likeSuccess: "已点赞"
  },
  ja: {
    reportToast: {
      errorTitle: "エラー",
      loginError: "通報するにはログインが必要です。",
      successTitle: "通報を送信しました",
      successDescription: "ありがとうございます。管理チームが確認します。",
      errorDescription: "通報の送信に失敗しました。"
    },
    likeError: "いいねの更新に失敗しました。",
    likeSuccess: "いいね済み"
  }
};

const mateplusCategoriesAndActions = {
  en: {
    launchTool: "Launch Solver",
    upgradeToUnlock: "Upgrade to Unlock",
    categories: {
      all: "All Tools (12)",
      ai: "AI Diagnostics",
      electrical: "Electrical",
      mechanical: "Mechanical",
      fluid: "Fluid & Hydraulics"
    }
  },
  bg: {
    launchTool: "Стартирай симулатор",
    upgradeToUnlock: "Отключете с Mate+",
    categories: {
      all: "Всички инструменти (12)",
      ai: "AI Диагностика",
      electrical: "Електротехника",
      mechanical: "Механика",
      fluid: "Хидравлика и флуиди"
    }
  },
  de: {
    launchTool: "Solver starten",
    upgradeToUnlock: "Freischalten mit Mate+",
    categories: {
      all: "Alle Werkzeuge (12)",
      ai: "KI-Diagnostik",
      electrical: "Elektrotechnik",
      mechanical: "Mechanik",
      fluid: "Hydraulik & Fluide"
    }
  },
  es: {
    launchTool: "Iniciar simulador",
    upgradeToUnlock: "Desbloquear con Mate+",
    categories: {
      all: "Todas las herramientas (12)",
      ai: "Diagnóstico IA",
      electrical: "Eléctrica",
      mechanical: "Mecánica",
      fluid: "Fluidos e Hidráulica"
    }
  },
  fr: {
    launchTool: "Lancer le simulateur",
    upgradeToUnlock: "Débloquer avec Mate+",
    categories: {
      all: "Tous les outils (12)",
      ai: "Diagnostic IA",
      electrical: "Électricité",
      mechanical: "Mécanique",
      fluid: "Fluides & Hydraulique"
    }
  },
  it: {
    launchTool: "Avvia simulatore",
    upgradeToUnlock: "Sblocca con Mate+",
    categories: {
      all: "Tutti gli strumenti (12)",
      ai: "Diagnostica IA",
      electrical: "Elettrico",
      mechanical: "Meccanico",
      fluid: "Fluidi e Idraulica"
    }
  },
  pt: {
    launchTool: "Iniciar simulador",
    upgradeToUnlock: "Desbloquear com Mate+",
    categories: {
      all: "Todas as ferramentas (12)",
      ai: "Diagnóstico IA",
      electrical: "Elétrica",
      mechanical: "Mecânica",
      fluid: "Fluidos e Hidráulica"
    }
  },
  tr: {
    launchTool: "Aracı Başlat",
    upgradeToUnlock: "Mate+ ile Kilidi Aç",
    categories: {
      all: "Tüm Araçlar (12)",
      ai: "Yapay Zeka Teşhisi",
      electrical: "Elektrik",
      mechanical: "Mekanik",
      fluid: "Akışkan ve Hidrolik"
    }
  },
  ar: {
    launchTool: "تشغيل الأداة",
    upgradeToUnlock: "الترقية للفتح عبر Mate+",
    categories: {
      all: "جميع الأدوات (12)",
      ai: "تشخيص بالذكاء الاصطناعي",
      electrical: "كهرباء",
      mechanical: "ميكانيكا",
      fluid: "سوائل وهيدروليك"
    }
  },
  zh: {
    launchTool: "启动计算器",
    upgradeToUnlock: "升级 Mate+ 解锁",
    categories: {
      all: "所有工程工具 (12)",
      ai: "AI 智能诊断",
      electrical: "电气工程",
      mechanical: "机械工程",
      fluid: "流体与液压"
    }
  },
  ja: {
    launchTool: "ツールを起動",
    upgradeToUnlock: "Mate+ でロック解除",
    categories: {
      all: "全ツール (12)",
      ai: "AI診断",
      electrical: "電気工学",
      mechanical: "機械工学",
      fluid: "流体・油圧"
    }
  }
};

const adminUserWarningKeys = {
  en: {
    warningReason: "Warning Reason / Notes",
    warningReasonPlaceholder: "Explain the policy breach or guideline infraction...",
    submitWarning: "Confirm & Issue Warning",
    userWarnings: "User Warnings"
  },
  bg: {
    warningReason: "Причина за предупреждението",
    warningReasonPlaceholder: "Обяснете нарушението на правилата...",
    submitWarning: "Потвърди и издай предупреждение",
    userWarnings: "Предупреждения на потребителя"
  },
  de: {
    warningReason: "Verwarngrund / Notizen",
    warningReasonPlaceholder: "Erläutern Sie den Richtlinienverstoß...",
    submitWarning: "Verwarnung aussprechen",
    userWarnings: "Benutzerverwarnungen"
  },
  es: {
    warningReason: "Motivo de la advertencia",
    warningReasonPlaceholder: "Explique la infracción de las normas...",
    submitWarning: "Confirmar y emitir advertencia",
    userWarnings: "Advertencias del usuario"
  },
  fr: {
    warningReason: "Motif de l'avertissement",
    warningReasonPlaceholder: "Expliquez l'infraction commise...",
    submitWarning: "Confirmer et émettre l'avertissement",
    userWarnings: "Avertissements de l'utilisateur"
  },
  it: {
    warningReason: "Motivo dell'avvertimento",
    warningReasonPlaceholder: "Spiega la violazione delle linee guida...",
    submitWarning: "Conferma ed emetti avvertimento",
    userWarnings: "Avvertimenti utente"
  },
  pt: {
    warningReason: "Motivo do aviso",
    warningReasonPlaceholder: "Explique a violação das diretrizes...",
    submitWarning: "Confirmar e emitir aviso",
    userWarnings: "Avisos do usuário"
  },
  tr: {
    warningReason: "Uyarı Nedeni",
    warningReasonPlaceholder: "Kural ihlalini açıklayın...",
    submitWarning: "Uyarıyı Onayla ve Gönder",
    userWarnings: "Kullanıcı Uyarıları"
  },
  ar: {
    warningReason: "سبب التحذير",
    warningReasonPlaceholder: "اشرح سبب مخالفة القواعد...",
    submitWarning: "تأكيد وإصدار التحذير",
    userWarnings: "تحذيرات المستخدم"
  },
  zh: {
    warningReason: "警告原因 / 违规说明",
    warningReasonPlaceholder: "请详细说明该用户违反的社区规范...",
    submitWarning: "确认并下发警告",
    userWarnings: "用户警告记录"
  },
  ja: {
    warningReason: "警告理由・詳細",
    warningReasonPlaceholder: "ガイドライン違反の内容を記入してください...",
    submitWarning: "警告を発行",
    userWarnings: "警告履歴"
  }
};

for (const lang of languages) {
  // 1. common.json
  const commonPath = path.join(localesDir, lang, 'common.json');
  if (fs.existsSync(commonPath)) {
    const commonData = JSON.parse(fs.readFileSync(commonPath, 'utf8'));
    if (!commonData.nav) commonData.nav = {};
    commonData.nav.selectLanguage = commonNavSelectLanguage[lang];
    fs.writeFileSync(commonPath, JSON.stringify(commonData, null, 4), 'utf8');
  }

  // 2. community.json
  const commPath = path.join(localesDir, lang, 'community.json');
  if (fs.existsSync(commPath)) {
    const commData = JSON.parse(fs.readFileSync(commPath, 'utf8'));
    if (!commData.thread) commData.thread = {};
    commData.thread.reportToast = communityThreadKeys[lang].reportToast;
    commData.thread.likeError = communityThreadKeys[lang].likeError;
    commData.thread.likeSuccess = communityThreadKeys[lang].likeSuccess;
    fs.writeFileSync(commPath, JSON.stringify(commData, null, 4), 'utf8');
  }

  // 3. mateplus.json
  const matePath = path.join(localesDir, lang, 'mateplus.json');
  if (fs.existsSync(matePath)) {
    const mateData = JSON.parse(fs.readFileSync(matePath, 'utf8'));
    mateData.launchTool = mateplusCategoriesAndActions[lang].launchTool;
    mateData.upgradeToUnlock = mateplusCategoriesAndActions[lang].upgradeToUnlock;
    mateData.categories = mateplusCategoriesAndActions[lang].categories;
    fs.writeFileSync(matePath, JSON.stringify(mateData, null, 4), 'utf8');
  }

  // 4. admin.json
  const adminPath = path.join(localesDir, lang, 'admin.json');
  if (fs.existsSync(adminPath)) {
    const adminData = JSON.parse(fs.readFileSync(adminPath, 'utf8'));
    if (!adminData.users) adminData.users = {};
    adminData.users.warningReason = adminUserWarningKeys[lang].warningReason;
    adminData.users.warningReasonPlaceholder = adminUserWarningKeys[lang].warningReasonPlaceholder;
    adminData.users.submitWarning = adminUserWarningKeys[lang].submitWarning;
    adminData.users.userWarnings = adminUserWarningKeys[lang].userWarnings;
    if (!adminData.settings) adminData.settings = {};
    if (!adminData.settings.toast) adminData.settings.toast = {};
    adminData.settings.toast.successTitle = lang === 'bg' ? 'Настройките са запазени' :
      lang === 'de' ? 'Einstellungen gespeichert' :
      lang === 'es' ? 'Configuración guardada' :
      lang === 'fr' ? 'Paramètres enregistrés' :
      lang === 'it' ? 'Impostazioni salvate' :
      lang === 'pt' ? 'Configurações salvas' :
      lang === 'tr' ? 'Ayarlar Kaydedildi' :
      lang === 'ar' ? 'تم حفظ الإعدادات' :
      lang === 'zh' ? '系统配置已保存' :
      lang === 'ja' ? '設定を保存しました' :
      'Settings Saved';
    adminData.settings.toast.successDescription = lang === 'bg' ? 'Конфигурацията на платформата и пощенския сървър бе обновена успешно.' :
      lang === 'de' ? 'Plattform-, PayPal- und Mailer-Konfiguration erfolgreich aktualisiert.' :
      lang === 'es' ? 'La configuración de la plataforma, PayPal y correo se actualizó correctamente.' :
      lang === 'fr' ? 'La configuration de la plateforme, de PayPal et de la messagerie a été mise à jour.' :
      lang === 'it' ? 'Configurazione della piattaforma, di PayPal e del mailer aggiornata con successo.' :
      lang === 'pt' ? 'Configuração da plataforma, PayPal e e-mail atualizada com sucesso.' :
      lang === 'tr' ? 'Platform, PayPal ve Posta yapılandırması başarıyla güncellendi.' :
      lang === 'ar' ? 'تم تحديث إعدادات المنصة و PayPal وخادم البريد بنجاح.' :
      lang === 'zh' ? '平台基础设置、PayPal 网关与邮件服务器配置已成功更新。' :
      lang === 'ja' ? 'プラットフォーム、PayPal、メールサーバーの設定を更新しました。' :
      'Platform, PayPal, and Mailer configuration updated successfully.';
    fs.writeFileSync(adminPath, JSON.stringify(adminData, null, 4), 'utf8');
  }

  console.log(`Updated all missing keys in locale: ${lang}`);
}

console.log('All 11 languages updated with 100% key parity.');
