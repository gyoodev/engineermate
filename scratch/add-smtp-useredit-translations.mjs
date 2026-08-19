import fs from 'fs';
import path from 'path';

const localesDir = path.resolve(process.cwd(), 'src', 'locales');
const languages = ['en', 'bg', 'de', 'es', 'fr', 'it', 'pt', 'tr', 'ar', 'zh', 'ja'];

const smtpTranslations = {
  en: {
    title: "Mailer & SMTP Settings",
    description: "Configure outgoing SMTP mail server to automatically email responses to contact inquiries.",
    host: "SMTP Host",
    port: "Port",
    username: "SMTP Username / Email",
    password: "SMTP Password / App Password",
    senderName: "From Name",
    senderEmail: "From Email (Reply-To)",
    secureSsl: "SSL (Port 465)",
    testSectionTitle: "Test SMTP Server Handshake",
    testSectionDesc: "Send a verification email to test credentials and network delivery.",
    sendTest: "Send Test Email",
    testing: "Verifying...",
    testSuccessTitle: "SMTP Connection Verified",
    testFailedTitle: "SMTP Test Failed",
    missingCredsTitle: "Missing SMTP Credentials",
    missingCredsDesc: "Please fill in Host, Username, and Password before testing."
  },
  bg: {
    title: "Настройки за електронна поща (SMTP)",
    description: "Конфигурирайте изходящия SMTP сървър за автоматично изпращане на отговори по запитвания.",
    host: "SMTP хост",
    port: "Порт",
    username: "SMTP потребителско име / имейл",
    password: "SMTP парола / App Password",
    senderName: "Име на подател",
    senderEmail: "Имейл на подател (Reply-To)",
    secureSsl: "SSL (Порт 465)",
    testSectionTitle: "Тест на SMTP връзката",
    testSectionDesc: "Изпратете тестово съобщение за проверка на настройките и доставката.",
    sendTest: "Изпрати тестов имейл",
    testing: "Проверка...",
    testSuccessTitle: "SMTP връзката е потвърдена",
    testFailedTitle: "Грешка при SMTP тест",
    missingCredsTitle: "Липсват SMTP данни",
    missingCredsDesc: "Моля, попълнете хост, потребителско име и парола преди тест."
  },
  de: {
    title: "Mailer & SMTP-Einstellungen",
    description: "Konfigurieren Sie den ausgehenden SMTP-Server, um Antworten auf Kontaktanfragen automatisch per E-Mail zu versenden.",
    host: "SMTP-Host",
    port: "Port",
    username: "SMTP-Benutzername / E-Mail",
    password: "SMTP-Passwort / App-Passwort",
    senderName: "Absendername",
    senderEmail: "Absender-E-Mail (Reply-To)",
    secureSsl: "SSL (Port 465)",
    testSectionTitle: "SMTP-Verbindungstest",
    testSectionDesc: "Senden Sie eine Test-E-Mail zur Überprüfung der Anmeldedaten.",
    sendTest: "Test-E-Mail senden",
    testing: "Wird überprüft...",
    testSuccessTitle: "SMTP-Verbindung verifiziert",
    testFailedTitle: "SMTP-Test fehlgeschlagen",
    missingCredsTitle: "Fehlende SMTP-Zugangsdaten",
    missingCredsDesc: "Bitte geben Sie Host, Benutzername und Passwort ein."
  },
  es: {
    title: "Configuración de Correo y SMTP",
    description: "Configure el servidor de correo SMTP saliente para enviar respuestas automáticas a consultas.",
    host: "Host SMTP",
    port: "Puerto",
    username: "Usuario / Correo SMTP",
    password: "Contraseña SMTP / Contraseña de aplicación",
    senderName: "Nombre del remitente",
    senderEmail: "Correo del remitente (Reply-To)",
    secureSsl: "SSL (Puerto 465)",
    testSectionTitle: "Prueba de conexión SMTP",
    testSectionDesc: "Envíe un correo de prueba para verificar las credenciales y la entrega.",
    sendTest: "Enviar correo de prueba",
    testing: "Verificando...",
    testSuccessTitle: "Conexión SMTP verificada",
    testFailedTitle: "Prueba SMTP fallida",
    missingCredsTitle: "Credenciales SMTP incompletas",
    missingCredsDesc: "Complete Host, Usuario y Contraseña antes de probar."
  },
  fr: {
    title: "Configuration de la messagerie (SMTP)",
    description: "Configurez le serveur SMTP sortant pour envoyer automatiquement les réponses aux demandes de contact.",
    host: "Hôte SMTP",
    port: "Port",
    username: "Nom d'utilisateur / E-mail SMTP",
    password: "Mot de passe SMTP / Mot de passe d'application",
    senderName: "Nom de l'expéditeur",
    senderEmail: "E-mail de l'expéditeur (Reply-To)",
    secureSsl: "SSL (Port 465)",
    testSectionTitle: "Test de connexion SMTP",
    testSectionDesc: "Envoyez un e-mail de test pour vérifier la configuration et la livraison.",
    sendTest: "Envoyer un e-mail de test",
    testing: "Vérification...",
    testSuccessTitle: "Connexion SMTP vérifiée",
    testFailedTitle: "Échec du test SMTP",
    missingCredsTitle: "Identifiants SMTP manquants",
    missingCredsDesc: "Veuillez renseigner l'hôte, le nom d'utilisateur et le mot de passe."
  },
  it: {
    title: "Impostazioni Mailer e SMTP",
    description: "Configura il server SMTP in uscita per inviare automaticamente risposte alle richieste di contatto.",
    host: "Host SMTP",
    port: "Porta",
    username: "Nome utente / Email SMTP",
    password: "Password SMTP / Password per app",
    senderName: "Nome mittente",
    senderEmail: "Email mittente (Reply-To)",
    secureSsl: "SSL (Porta 465)",
    testSectionTitle: "Test di connessione SMTP",
    testSectionDesc: "Invia un'email di verifica per testare le credenziali.",
    sendTest: "Invia email di prova",
    testing: "Verifica in corso...",
    testSuccessTitle: "Connessione SMTP verificata",
    testFailedTitle: "Test SMTP non riuscito",
    missingCredsTitle: "Credenziali SMTP mancanti",
    missingCredsDesc: "Compila Host, Nome utente e Password prima di testare."
  },
  pt: {
    title: "Configurações de E-mail (SMTP)",
    description: "Configure o servidor SMTP de saída para enviar respostas automáticas às mensagens de contato.",
    host: "Host SMTP",
    port: "Porta",
    username: "Usuário / E-mail SMTP",
    password: "Senha SMTP / Senha de aplicativo",
    senderName: "Nome do remetente",
    senderEmail: "E-mail do remetente (Reply-To)",
    secureSsl: "SSL (Porta 465)",
    testSectionTitle: "Teste de conexão SMTP",
    testSectionDesc: "Envie um e-mail de teste para verificar as credenciais e a entrega.",
    sendTest: "Enviar e-mail de teste",
    testing: "Verificando...",
    testSuccessTitle: "Conexão SMTP verificada",
    testFailedTitle: "Falha no teste SMTP",
    missingCredsTitle: "Credenciais SMTP incompletas",
    missingCredsDesc: "Preencha Host, Usuário e Senha antes de testar."
  },
  tr: {
    title: "Posta ve SMTP Ayarları",
    description: "İletişim taleplerine doğrudan yanıt göndermek için giden SMTP posta sunucusunu yapılandırın.",
    host: "SMTP Sunucusu",
    port: "Bağlantı Noktası",
    username: "SMTP Kullanıcı Adı / E-posta",
    password: "SMTP Parolası / Uygulama Parolası",
    senderName: "Gönderen Adı",
    senderEmail: "Gönderen E-postası (Reply-To)",
    secureSsl: "SSL (Port 465)",
    testSectionTitle: "SMTP Bağlantı Testi",
    testSectionDesc: "Kimlik bilgilerini ve teslimatı doğrulamak için bir test e-postası gönderin.",
    sendTest: "Test E-postası Gönder",
    testing: "Doğrulanıyor...",
    testSuccessTitle: "SMTP Bağlantısı Doğrulandı",
    testFailedTitle: "SMTP Testi Başarısız",
    missingCredsTitle: "Eksik SMTP Bilgileri",
    missingCredsDesc: "Lütfen test etmeden önce Sunucu, Kullanıcı Adı ve Parola alanlarını doldurun."
  },
  ar: {
    title: "إعدادات البريد و SMTP",
    description: "قم بتهيئة خادم SMTP الصادر لإرسال الردود التلقائية على استفسارات التواصل.",
    host: "مضيف SMTP",
    port: "المنفذ",
    username: "اسم مستخدم / بريد SMTP",
    password: "كلمة مرور SMTP / كلمة مرور التطبيق",
    senderName: "اسم المرسل",
    senderEmail: "بريد المرسل (Reply-To)",
    secureSsl: "SSL (منفذ 465)",
    testSectionTitle: "اختبار اتصال خادم SMTP",
    testSectionDesc: "أرسل بريداً تجريبياً لاختبار صحة بيانات الاعتماد.",
    sendTest: "إرسال بريد تجريبي",
    testing: "جارٍ التحقق...",
    testSuccessTitle: "تم التحقق من اتصال SMTP بنجاح",
    testFailedTitle: "فشل اختبار SMTP",
    missingCredsTitle: "بيانات SMTP غير مكتملة",
    missingCredsDesc: "يرجى إدخال المضيف واسم المستخدم وكلمة المرور قبل الاختبار."
  },
  zh: {
    title: "邮件发送与 SMTP 配置",
    description: "配置外发 SMTP 邮件服务器，以便自动向联系咨询者发送答复邮件。",
    host: "SMTP 主机",
    port: "端口",
    username: "SMTP 用户名 / 邮箱",
    password: "SMTP 密码 / 授权应用密码",
    senderName: "发件人名称",
    senderEmail: "发件人邮箱 (Reply-To)",
    secureSsl: "SSL 安全连接 (465 端口)",
    testSectionTitle: "SMTP 服务器握手测试",
    testSectionDesc: "发送一封验证邮件以测试凭据有效性与网络投递。",
    sendTest: "发送测试邮件",
    testing: "正在验证...",
    testSuccessTitle: "SMTP 连接验证成功",
    testFailedTitle: "SMTP 连接测试失败",
    missingCredsTitle: "SMTP 凭据不完整",
    missingCredsDesc: "请在测试前完整填写主机、用户名和密码。"
  },
  ja: {
    title: "メール送信・SMTP設定",
    description: "お問い合わせへの返信を自動送信するための送信SMTPサーバーを設定します。",
    host: "SMTPホスト",
    port: "ポート",
    username: "SMTPユーザー名 / メールアドレス",
    password: "SMTPパスワード / アプリパスワード",
    senderName: "送信者名",
    senderEmail: "送信元アドレス (Reply-To)",
    secureSsl: "SSL接続 (ポート465)",
    testSectionTitle: "SMTP接続テスト",
    testSectionDesc: "認証情報と送信疎通を確認するためのテストメールを送信します。",
    sendTest: "テストメール送信",
    testing: "確認中...",
    testSuccessTitle: "SMTP接続を確認しました",
    testFailedTitle: "SMTPテストに失敗しました",
    missingCredsTitle: "SMTP認証情報が不足しています",
    missingCredsDesc: "テスト前にホスト、ユーザー名、パスワードを入力してください。"
  }
};

const userEditTranslations = {
  en: {
    title: "Edit User Account Details",
    subtitle: "Modify profile credentials, system roles, subscription state, and suspension.",
    fullName: "Full Name",
    email: "Email Address",
    systemRole: "System Role",
    planAction: "Mate+ Subscription Action",
    company: "Company / Plant",
    jobTitle: "Job Title / Specialization",
    phone: "Phone Number",
    suspendAccount: "Suspend Account Access",
    suspendAccountDesc: "Temporarily disable user login and block access to calculators.",
    adminNotes: "Internal Administrative Notes",
    cancel: "Cancel",
    saveButton: "Save User Details",
    savedTitle: "User Profile Updated",
    savedDesc: "Details were updated successfully."
  },
  bg: {
    title: "Редактиране на потребителски профил",
    subtitle: "Промяна на данни, роли в системата, състояние на абонамента и блокиране.",
    fullName: "Пълно име",
    email: "Имейл адрес",
    systemRole: "Системна роля",
    planAction: "Действие за Mate+ абонамент",
    company: "Компания / Завод",
    jobTitle: "Длъжност / Специализация",
    phone: "Телефонен номер",
    suspendAccount: "Блокиране на достъпа",
    suspendAccountDesc: "Временно забранява влизането и достъпа до калкулаторите.",
    adminNotes: "Вътрешни административни бележки",
    cancel: "Отказ",
    saveButton: "Запази промените",
    savedTitle: "Профилът е обновен",
    savedDesc: "Данните на потребителя бяха успешно обновени."
  },
  de: {
    title: "Benutzerdetails bearbeiten",
    subtitle: "Ändern Sie Profildaten, Systemrollen, Abonnementstatus und Kontosperren.",
    fullName: "Vollständiger Name",
    email: "E-Mail-Adresse",
    systemRole: "Systemrolle",
    planAction: "Mate+ Abonnement-Aktion",
    company: "Unternehmen / Werk",
    jobTitle: "Berufsbezeichnung / Fachgebiet",
    phone: "Telefonnummer",
    suspendAccount: "Konto sperren",
    suspendAccountDesc: "Deaktiviert die Anmeldung und den Zugriff auf Rechner vorübergehend.",
    adminNotes: "Interne Admin-Notizen",
    cancel: "Abbrechen",
    saveButton: "Benutzerdaten speichern",
    savedTitle: "Benutzerprofil aktualisiert",
    savedDesc: "Die Details wurden erfolgreich gespeichert."
  },
  es: {
    title: "Editar detalles del usuario",
    subtitle: "Modifique datos de perfil, roles de sistema, suscripción y suspensiones.",
    fullName: "Nombre completo",
    email: "Correo electrónico",
    systemRole: "Rol en el sistema",
    planAction: "Acción de suscripción Mate+",
    company: "Empresa / Planta",
    jobTitle: "Cargo / Especialidad",
    phone: "Número de teléfono",
    suspendAccount: "Suspender acceso a la cuenta",
    suspendAccountDesc: "Deshabilita temporalmente el inicio de sesión y el uso de calculadoras.",
    adminNotes: "Notas administrativas internas",
    cancel: "Cancelar",
    saveButton: "Guardar detalles",
    savedTitle: "Perfil de usuario actualizado",
    savedDesc: "Los datos se han guardado correctamente."
  },
  fr: {
    title: "Modifier les détails de l'utilisateur",
    subtitle: "Modifiez les informations du profil, les rôles, l'abonnement et la suspension.",
    fullName: "Nom complet",
    email: "Adresse e-mail",
    systemRole: "Rôle système",
    planAction: "Action d'abonnement Mate+",
    company: "Entreprise / Usine",
    jobTitle: "Poste / Spécialisation",
    phone: "Numéro de téléphone",
    suspendAccount: "Suspendre l'accès au compte",
    suspendAccountDesc: "Désactive temporairement la connexion et l'accès aux outils.",
    adminNotes: "Notes administratives internes",
    cancel: "Annuler",
    saveButton: "Enregistrer les modifications",
    savedTitle: "Profil utilisateur mis à jour",
    savedDesc: "Les détails ont été mis à jour avec succès."
  },
  it: {
    title: "Modifica dettagli utente",
    subtitle: "Modifica dati profilo, ruoli di sistema, stato abbonamento e sospensione.",
    fullName: "Nome completo",
    email: "Indirizzo email",
    systemRole: "Ruolo di sistema",
    planAction: "Azione abbonamento Mate+",
    company: "Azienda / Stabilimento",
    jobTitle: "Ruolo / Specializzazione",
    phone: "Numero di telefono",
    suspendAccount: "Sospendi accesso all'account",
    suspendAccountDesc: "Disabilita temporaneamente il login e l'accesso ai calcolatori.",
    adminNotes: "Note amministrative interne",
    cancel: "Annulla",
    saveButton: "Salva dettagli utente",
    savedTitle: "Profilo utente aggiornato",
    savedDesc: "I dati sono stati salvati con successo."
  },
  pt: {
    title: "Editar detalhes do usuário",
    subtitle: "Modifique credenciais de perfil, funções, assinatura e suspensão de conta.",
    fullName: "Nome completo",
    email: "Endereço de e-mail",
    systemRole: "Função no sistema",
    planAction: "Ação de assinatura Mate+",
    company: "Empresa / Unidade",
    jobTitle: "Cargo / Especialidade",
    phone: "Número de telefone",
    suspendAccount: "Suspender acesso à conta",
    suspendAccountDesc: "Desativa temporariamente o login e bloqueia acesso a calculadoras.",
    adminNotes: "Notas administrativas internas",
    cancel: "Cancelar",
    saveButton: "Salvar dados do usuário",
    savedTitle: "Perfil do usuário atualizado",
    savedDesc: "Os detalhes foram atualizados com sucesso."
  },
  tr: {
    title: "Kullanıcı Bilgilerini Düzenle",
    subtitle: "Profil bilgilerini, sistem rollerini, abonelik durumunu ve askıya alma ayarlarını değiştirin.",
    fullName: "Tam Adı",
    email: "E-posta Adresi",
    systemRole: "Sistem Rolü",
    planAction: "Mate+ Abonelik İşlemi",
    company: "Şirket / Tesis",
    jobTitle: "Unvan / Uzmanlık",
    phone: "Telefon Numarası",
    suspendAccount: "Hesap Erişimini Askıya Al",
    suspendAccountDesc: "Kullanıcı girişini ve araçlara erişimi geçici olarak engeller.",
    adminNotes: "Dahili Yönetici Notları",
    cancel: "İptal",
    saveButton: "Bilgileri Kaydet",
    savedTitle: "Kullanıcı Profili Güncellendi",
    savedDesc: "Bilgiler başarıyla güncellendi."
  },
  ar: {
    title: "تعديل بيانات المستخدم",
    subtitle: "تعديل بيانات الحساب، والأدوار، وحالة الاشتراك، وتعليق الحساب.",
    fullName: "الاسم الكامل",
    email: "البريد الإلكتروني",
    systemRole: "الدور في النظام",
    planAction: "إجراء اشتراك Mate+",
    company: "الشركة / المنشأة",
    jobTitle: "المسمى الوظيفي / التخصص",
    phone: "رقم الهاتف",
    suspendAccount: "تعليق وصول الحساب",
    suspendAccountDesc: "تعطيل تسجيل الدخول والوصول للآلات الحاسبة مؤقتاً.",
    adminNotes: "ملاحظات إدارية داخلية",
    cancel: "إلغاء",
    saveButton: "حفظ بيانات المستخدم",
    savedTitle: "تم تحديث ملف المستخدم",
    savedDesc: "تم تحديث البيانات بنجاح."
  },
  zh: {
    title: "编辑用户账户详情",
    subtitle: "修改用户资料、系统角色、订阅周期以及账户停用设置。",
    fullName: "用户全名",
    email: "电子邮箱",
    systemRole: "系统角色",
    planAction: "Mate+ 订阅操作",
    company: "所属企业 / 厂区",
    jobTitle: "职位 / 专业方向",
    phone: "联系电话",
    suspendAccount: "停用 / 封禁账户",
    suspendAccountDesc: "临时禁止该用户登录系统并锁定高级计算器访问权限。",
    adminNotes: "内部管理员备注",
    cancel: "取消",
    saveButton: "保存用户详情",
    savedTitle: "用户档案已更新",
    savedDesc: "用户信息已成功保存。"
  },
  ja: {
    title: "ユーザー情報の編集",
    subtitle: "プロフィール情報、権限ロール、サブスクリプション状態、アカウント停止を設定します。",
    fullName: "氏名",
    email: "メールアドレス",
    systemRole: "システム権限",
    planAction: "Mate+ サブスクリプション操作",
    company: "会社名・所属工場",
    jobTitle: "役職・専門分野",
    phone: "電話番号",
    suspendAccount: "アカウント利用停止",
    suspendAccountDesc: "ログインおよび計算ツールへのアクセスを一時的に制限します。",
    adminNotes: "管理者用内部メモ",
    cancel: "キャンセル",
    saveButton: "ユーザー情報を保存",
    savedTitle: "ユーザー情報を更新しました",
    savedDesc: "アカウント情報が正常に保存されました。"
  }
};

const usersHeaderTranslations = {
  en: {
    title: "User Accounts & Access Governance",
    subtitle: "Edit user profile data, configure system roles, manage Mate+ subscriptions, and monitor account health.",
    searchPlaceholder: "Search user, email, company, ID..."
  },
  bg: {
    title: "Потребителски профили и управление на достъпа",
    subtitle: "Редактирайте данни, конфигурирайте роли, управлявайте Mate+ абонаменти и следете състоянието на акаунтите.",
    searchPlaceholder: "Търсене по потребител, имейл, компания, ID..."
  },
  de: {
    title: "Benutzerkonten & Zugriffsverwaltung",
    subtitle: "Bearbeiten Sie Benutzerdaten, verwalten Sie Systemrollen und Mate+ Abonnements.",
    searchPlaceholder: "Benutzer, E-Mail, Firma, ID suchen..."
  },
  es: {
    title: "Cuentas de usuario y gobernanza de acceso",
    subtitle: "Edite datos de perfil, configure roles del sistema y administre suscripciones Mate+.",
    searchPlaceholder: "Buscar usuario, correo, empresa, ID..."
  },
  fr: {
    title: "Comptes utilisateurs & Gouvernance des accès",
    subtitle: "Modifiez les profils, configurez les rôles et gérez les abonnements Mate+.",
    searchPlaceholder: "Rechercher utilisateur, e-mail, entreprise, ID..."
  },
  it: {
    title: "Account utente e gestione accessi",
    subtitle: "Modifica i profili utente, configura i ruoli e gestisci gli abbonamenti Mate+.",
    searchPlaceholder: "Cerca utente, email, azienda, ID..."
  },
  pt: {
    title: "Contas de Usuário & Governança de Acesso",
    subtitle: "Edite dados de perfil, configure funções do sistema e gerencie assinaturas Mate+.",
    searchPlaceholder: "Buscar usuário, e-mail, empresa, ID..."
  },
  tr: {
    title: "Kullanıcı Hesapları ve Erişim Yönetimi",
    subtitle: "Profil verilerini düzenleyin, sistem rollerini yapılandırın ve Mate+ aboneliklerini yönetin.",
    searchPlaceholder: "Kullanıcı, e-posta, şirket, ID ara..."
  },
  ar: {
    title: "حسابات المستخدمين وإدارة الوصول",
    subtitle: "تعديل بيانات المستخدمين، وتهيئة الأدوار، وإدارة اشتراكات Mate+ ومتابعة الحسابات.",
    searchPlaceholder: "البحث عن مستخدم، بريد، شركة، معرف..."
  },
  zh: {
    title: "用户账户与访问控制中心",
    subtitle: "编辑用户档案信息、配置系统角色、管理 Mate+ 会员订阅并监控账户健康状态。",
    searchPlaceholder: "搜索用户、邮箱、企业、ID..."
  },
  ja: {
    title: "ユーザーアカウント＆アクセス管理",
    subtitle: "プロフィール情報の編集、システムロールの設定、Mate+ サブスクリプション管理を行います。",
    searchPlaceholder: "ユーザー名、メール、企業名、IDで検索..."
  }
};

for (const lang of languages) {
  const adminPath = path.join(localesDir, lang, 'admin.json');
  if (fs.existsSync(adminPath)) {
    const adminData = JSON.parse(fs.readFileSync(adminPath, 'utf8'));

    // 1. Add SMTP settings translations
    if (!adminData.settings) adminData.settings = {};
    adminData.settings.smtp = smtpTranslations[lang];

    // 2. Add User Edit translations
    adminData.userEdit = userEditTranslations[lang];

    // 3. Add Users Header translations
    adminData.users = {
      ...(adminData.users || {}),
      ...usersHeaderTranslations[lang],
    };

    // 4. Update contactAdmin translations with mailer note
    if (!adminData.contactAdmin) adminData.contactAdmin = {};
    adminData.contactAdmin.replyAndEmailed = lang === 'bg' ? 'Отговорът е записан и изпратен по имейл' :
      lang === 'de' ? 'Antwort gespeichert & per E-Mail versendet' :
      lang === 'es' ? 'Respuesta guardada y enviada por correo' :
      lang === 'fr' ? 'Réponse enregistrée et envoyée par e-mail' :
      lang === 'it' ? 'Risposta salvata e inviata via email' :
      lang === 'pt' ? 'Resposta salva e enviada por e-mail' :
      lang === 'tr' ? 'Yanıt Kaydedildi ve E-postalandı' :
      lang === 'ar' ? 'تم حفظ الرد وإرساله عبر البريد' :
      lang === 'zh' ? '答复已保存并已通过邮件发出' :
      lang === 'ja' ? '回答を保存しメール送信しました' :
      'Reply Saved & Emailed';

    adminData.contactAdmin.smtpDisabledNote = lang === 'bg' ? 'Записано в хронологията. Забележка: Изходящият SMTP сървър е изключен в настройките.' :
      lang === 'de' ? 'Im Verlauf protokolliert. Hinweis: Ausgehender SMTP-Server ist in den Einstellungen deaktiviert.' :
      lang === 'es' ? 'Registrado en el historial. Nota: El servidor SMTP saliente está desactivado en la configuración.' :
      lang === 'fr' ? 'Enregistré dans l\'historique. Remarque : Le serveur SMTP sortant est désactivé dans les paramètres.' :
      lang === 'it' ? 'Registrato nella cronologia. Nota: Il server SMTP in uscita è disabilitato nelle impostazioni.' :
      lang === 'pt' ? 'Registrado no histórico. Nota: O servidor SMTP de saída está desativado nas configurações.' :
      lang === 'tr' ? 'Geçmişe kaydedildi. Not: Giden SMTP posta sunucusu Ayarlar kısmında devre dışı bırakılmıştır.' :
      lang === 'ar' ? 'تم التسجيل في السجل. ملاحظة: خادم SMTP الصادر معطل في الإعدادات.' :
      lang === 'zh' ? '已记录至历史档案。注意：外发 SMTP 服务在系统设置中处于停用状态。' :
      lang === 'ja' ? '履歴に記録されました。注: 送信SMTPサーバーは設定画面で無効化されています。' :
      'Logged in inquiry history. Note: Outgoing SMTP is disabled in Settings.';

    fs.writeFileSync(adminPath, JSON.stringify(adminData, null, 4), 'utf8');
    console.log(`Updated admin.json for ${lang}`);
  }
}

console.log('Successfully updated all 11 languages with SMTP, Mailer, and User Editing translations.');
