import fs from 'fs';
import path from 'path';

const localesDir = path.resolve(process.cwd(), 'src', 'locales');

const communityTranslations = {
  en: {
    lockedBadge: "Locked",
    lockThread: "Lock Discussion",
    unlockThread: "Unlock Discussion",
    lockedThreadTitle: "This discussion is locked",
    lockedThreadDescription: "Posting replies and comments has been disabled by a moderator.",
    lockedModeratorNote: "This thread is locked for regular members. As an admin or moderator, you can still post replies or unlock it.",
    lockSuccessTitle: "Discussion Locked",
    lockSuccessDescription: "This thread is now locked. Regular users cannot reply.",
    unlockSuccessTitle: "Discussion Unlocked",
    unlockSuccessDescription: "This thread is now open for new replies."
  },
  bg: {
    lockedBadge: "Заключена",
    lockThread: "Заключване на дискусията",
    unlockThread: "Отключване на дискусията",
    lockedThreadTitle: "Тази дискусия е заключена",
    lockedThreadDescription: "Публикуването на отговори и коментари е спряно от модератор.",
    lockedModeratorNote: "Тази тема е заключена за обикновени потребители. Като администратор или модератор, вие все още можете да отговаряте или да я отключите.",
    lockSuccessTitle: "Темата е заключена",
    lockSuccessDescription: "Дискусията вече е заключена. Обикновени потребители не могат да пишат.",
    unlockSuccessTitle: "Темата е отключена",
    unlockSuccessDescription: "Дискусията е отворена отново за нови отговори."
  },
  de: {
    lockedBadge: "Gesperrt",
    lockThread: "Diskussion sperren",
    unlockThread: "Diskussion entsperren",
    lockedThreadTitle: "Diese Diskussion ist gesperrt",
    lockedThreadDescription: "Das Verfassen von Antworten und Kommentaren wurde von einem Moderator deaktiviert.",
    lockedModeratorNote: "Dieser Thread ist für reguläre Mitglieder gesperrt. Als Administrator oder Moderator können Sie weiterhin antworten oder ihn entsperren.",
    lockSuccessTitle: "Diskussion gesperrt",
    lockSuccessDescription: "Dieser Thread ist nun gesperrt. Reguläre Benutzer können nicht antworten.",
    unlockSuccessTitle: "Diskussion entsperrt",
    unlockSuccessDescription: "Dieser Thread ist wieder für neue Antworten geöffnet."
  },
  es: {
    lockedBadge: "Bloqueado",
    lockThread: "Bloquear debate",
    unlockThread: "Desbloquear debate",
    lockedThreadTitle: "Este debate está bloqueado",
    lockedThreadDescription: "Un moderador ha deshabilitado la publicación de respuestas y comentarios.",
    lockedModeratorNote: "Este hilo está bloqueado para miembros regulares. Como administrador o moderador, aún puedes responder o desbloquearlo.",
    lockSuccessTitle: "Debate bloqueado",
    lockSuccessDescription: "Este hilo ahora está bloqueado. Los usuarios regulares no pueden responder.",
    unlockSuccessTitle: "Debate desbloqueado",
    unlockSuccessDescription: "Este hilo ahora está abierto para nuevas respuestas."
  },
  fr: {
    lockedBadge: "Verrouillé",
    lockThread: "Verrouiller la discussion",
    unlockThread: "Déverrouiller la discussion",
    lockedThreadTitle: "Cette discussion est verrouillée",
    lockedThreadDescription: "La publication de réponses et de commentaires a été désactivée par un modérateur.",
    lockedModeratorNote: "Ce fil est verrouillé pour les membres réguliers. En tant qu'administrateur ou modérateur, vous pouvez toujours répondre ou le déverrouiller.",
    lockSuccessTitle: "Discussion verrouillée",
    lockSuccessDescription: "Ce fil est désormais verrouillé. Les utilisateurs réguliers ne peuvent pas répondre.",
    unlockSuccessTitle: "Discussion déverrouillée",
    unlockSuccessDescription: "Ce fil est maintenant ouvert aux nouvelles réponses."
  },
  it: {
    lockedBadge: "Bloccato",
    lockThread: "Blocca discussione",
    unlockThread: "Sblocca discussione",
    lockedThreadTitle: "Questa discussione è bloccata",
    lockedThreadDescription: "L'invio di risposte e commenti è stato disabilitato da un moderatore.",
    lockedModeratorNote: "Questo thread è bloccato per i membri standard. Come amministratore o moderatore, puoi ancora rispondere o sbloccarlo.",
    lockSuccessTitle: "Discussione bloccata",
    lockSuccessDescription: "Questo thread è ora bloccato. Gli utenti standard non possono rispondere.",
    unlockSuccessTitle: "Discussione sbloccata",
    unlockSuccessDescription: "Questo thread è ora aperto a nuove risposte."
  },
  pt: {
    lockedBadge: "Bloqueado",
    lockThread: "Bloquear discussão",
    unlockThread: "Desbloquear discussão",
    lockedThreadTitle: "Esta discussão está bloqueada",
    lockedThreadDescription: "A publicação de respostas e comentários foi desativada por um moderador.",
    lockedModeratorNote: "Este tópico está bloqueado para membros padrão. Como administrador ou moderador, ainda pode responder ou desbloqueá-lo.",
    lockSuccessTitle: "Discussão bloqueada",
    lockSuccessDescription: "Este tópico está agora bloqueado. Utilizadores padrão não podem responder.",
    unlockSuccessTitle: "Discussão desbloqueada",
    unlockSuccessDescription: "Este tópico está agora aberto para novas respostas."
  },
  tr: {
    lockedBadge: "Kilitli",
    lockThread: "Tartışmayı Kilitle",
    unlockThread: "Tartışmanın Kilidini Aç",
    lockedThreadTitle: "Bu tartışma kilitlendi",
    lockedThreadDescription: "Yanıt ve yorum gönderme bir moderatör tarafından devre dışı bırakıldı.",
    lockedModeratorNote: "Bu konu normal üyeler için kilitlidir. Yönetici veya moderatör olarak yanıt gönderebilir veya kilidi açabilirsiniz.",
    lockSuccessTitle: "Tartışma Kilitlendi",
    lockSuccessDescription: "Bu konu artık kilitli. Normal kullanıcılar yanıt yazamaz.",
    unlockSuccessTitle: "Tartışmanın Kilidi Açıldı",
    unlockSuccessDescription: "Bu konu artık yeni yanıtlar için açıktır."
  },
  ar: {
    lockedBadge: "مغلق",
    lockThread: "قفل المناقشة",
    unlockThread: "إلغاء قفل المناقشة",
    lockedThreadTitle: "هذه المناقشة مغلقة",
    lockedThreadDescription: "تم تعطيل نشر الردود والتعليقات بواسطة المشرف.",
    lockedModeratorNote: "هذا الموضوع مقفل للأعضاء العاديين. بصفتك مشرفًا أو مديرًا، لا يزال بإمكانك الرد أو إلغاء القفل.",
    lockSuccessTitle: "تم قفل المناقشة",
    lockSuccessDescription: "هذا الموضوع مغلق الآن. لا يمكن للمستخدمين العاديين الرد.",
    unlockSuccessTitle: "تم إلغاء قفل المناقشة",
    unlockSuccessDescription: "هذا الموضوع مفتوح الآن للردود الجديدة."
  },
  zh: {
    lockedBadge: "已锁定",
    lockThread: "锁定讨论",
    unlockThread: "解锁讨论",
    lockedThreadTitle: "此讨论已被锁定",
    lockedThreadDescription: "版主已禁用发布回复和评论功能。",
    lockedModeratorNote: "此帖子已对普通成员锁定。作为管理员或版主，您仍可发布回复或解除锁定。",
    lockSuccessTitle: "讨论已锁定",
    lockSuccessDescription: "此讨论现已锁定，普通用户无法回复。",
    unlockSuccessTitle: "讨论已解锁",
    unlockSuccessDescription: "此讨论现已重新开放回复。"
  },
  ja: {
    lockedBadge: "ロック中",
    lockThread: "ディスカッションをロック",
    unlockThread: "ディスカッションのロック解除",
    lockedThreadTitle: "このディスカッションはロックされています",
    lockedThreadDescription: "モデレーターにより返信とコメントの投稿が無効化されています。",
    lockedModeratorNote: "このスレッドは一般メンバーに対してロックされています。管理者またはモデレーターとして返信するか、ロックを解除できます。",
    lockSuccessTitle: "ディスカッションをロックしました",
    lockSuccessDescription: "このスレッドはロックされました。一般ユーザーは返信できません。",
    unlockSuccessTitle: "ディスカッションのロックを解除しました",
    unlockSuccessDescription: "このスレッドへの新しい返信が再開されました。"
  }
};

const adminTranslations = {
  en: {
    locked: "Locked",
    unlocked: "Open",
    lockThread: "Lock Discussion",
    unlockThread: "Unlock Discussion",
    toastLockSuccessTitle: "Thread Status Updated",
    toastLockSuccessDescription: "Discussion has been locked.",
    toastUnlockSuccessTitle: "Thread Status Updated",
    toastUnlockSuccessDescription: "Discussion has been unlocked."
  },
  bg: {
    locked: "Заключена",
    unlocked: "Отворена",
    lockThread: "Заключи дискусия",
    unlockThread: "Отключи дискусия",
    toastLockSuccessTitle: "Статусът е обновен",
    toastLockSuccessDescription: "Дискусията беше успешно заключена.",
    toastUnlockSuccessTitle: "Статусът е обновен",
    toastUnlockSuccessDescription: "Дискусията беше успешно отключена."
  },
  de: {
    locked: "Gesperrt",
    unlocked: "Offen",
    lockThread: "Diskussion sperren",
    unlockThread: "Diskussion entsperren",
    toastLockSuccessTitle: "Status aktualisiert",
    toastLockSuccessDescription: "Die Diskussion wurde gesperrt.",
    toastUnlockSuccessTitle: "Status aktualisiert",
    toastUnlockSuccessDescription: "Die Diskussion wurde entsperrt."
  },
  es: {
    locked: "Bloqueado",
    unlocked: "Abierto",
    lockThread: "Bloquear debate",
    unlockThread: "Desbloquear debate",
    toastLockSuccessTitle: "Estado actualizado",
    toastLockSuccessDescription: "El debate ha sido bloqueado.",
    toastUnlockSuccessTitle: "Estado actualizado",
    toastUnlockSuccessDescription: "El debate ha sido desbloqueado."
  },
  fr: {
    locked: "Verrouillé",
    unlocked: "Ouvert",
    lockThread: "Verrouiller la discussion",
    unlockThread: "Déverrouiller la discussion",
    toastLockSuccessTitle: "Statut mis à jour",
    toastLockSuccessDescription: "La discussion a été verrouillée.",
    toastUnlockSuccessTitle: "Statut mis à jour",
    toastUnlockSuccessDescription: "La discussion a été déverrouillée."
  },
  it: {
    locked: "Bloccato",
    unlocked: "Aperto",
    lockThread: "Blocca discussione",
    unlockThread: "Sblocca discussione",
    toastLockSuccessTitle: "Stato aggiornato",
    toastLockSuccessDescription: "La discussione è stata bloccata.",
    toastUnlockSuccessTitle: "Stato aggiornato",
    toastUnlockSuccessDescription: "La discussione è stata sbloccata."
  },
  pt: {
    locked: "Bloqueado",
    unlocked: "Aberto",
    lockThread: "Bloquear discussão",
    unlockThread: "Desbloquear discussão",
    toastLockSuccessTitle: "Estado atualizado",
    toastLockSuccessDescription: "A discussão foi bloqueada.",
    toastUnlockSuccessTitle: "Estado atualizado",
    toastUnlockSuccessDescription: "A discussão foi desbloqueada."
  },
  tr: {
    locked: "Kilitli",
    unlocked: "Açık",
    lockThread: "Tartışmayı Kilitle",
    unlockThread: "Tartışmanın Kilidini Aç",
    toastLockSuccessTitle: "Durum Güncellendi",
    toastLockSuccessDescription: "Tartışma kilitlendi.",
    toastUnlockSuccessTitle: "Durum Güncellendi",
    toastUnlockSuccessDescription: "Tartışmanın kilidi açıldı."
  },
  ar: {
    locked: "مغلق",
    unlocked: "مفتوح",
    lockThread: "قفل المناقشة",
    unlockThread: "إلغاء قفل المناقشة",
    toastLockSuccessTitle: "تم تحديث الحالة",
    toastLockSuccessDescription: "تم قفل المناقشة بنجاح.",
    toastUnlockSuccessTitle: "تم تحديث الحالة",
    toastUnlockSuccessDescription: "تم إلغاء قفل المناقشة بنجاح."
  },
  zh: {
    locked: "已锁定",
    unlocked: "开放",
    lockThread: "锁定讨论",
    unlockThread: "解锁讨论",
    toastLockSuccessTitle: "状态已更新",
    toastLockSuccessDescription: "讨论已锁定。",
    toastUnlockSuccessTitle: "状态已更新",
    toastUnlockSuccessDescription: "讨论已解锁。"
  },
  ja: {
    locked: "ロック中",
    unlocked: "公開中",
    lockThread: "ディスカッションをロック",
    unlockThread: "ディスカッションのロック解除",
    toastLockSuccessTitle: "ステータスを更新しました",
    toastLockSuccessDescription: "ディスカッションがロックされました。",
    toastUnlockSuccessTitle: "ステータスを更新しました",
    toastUnlockSuccessDescription: "ディスカッションのロックが解除されました。"
  }
};

const languages = ['en', 'bg', 'de', 'es', 'fr', 'it', 'pt', 'tr', 'ar', 'zh', 'ja'];

for (const lang of languages) {
  // Update community.json
  const commPath = path.join(localesDir, lang, 'community.json');
  if (fs.existsSync(commPath)) {
    const data = JSON.parse(fs.readFileSync(commPath, 'utf8'));
    if (!data.thread) data.thread = {};
    const tData = communityTranslations[lang];
    data.thread.lockedBadge = tData.lockedBadge;
    data.thread.lockThread = tData.lockThread;
    data.thread.unlockThread = tData.unlockThread;
    data.thread.lockedThreadTitle = tData.lockedThreadTitle;
    data.thread.lockedThreadDescription = tData.lockedThreadDescription;
    data.thread.lockedModeratorNote = tData.lockedModeratorNote;
    data.thread.lockSuccessTitle = tData.lockSuccessTitle;
    data.thread.lockSuccessDescription = tData.lockSuccessDescription;
    data.thread.unlockSuccessTitle = tData.unlockSuccessTitle;
    data.thread.unlockSuccessDescription = tData.unlockSuccessDescription;
    fs.writeFileSync(commPath, JSON.stringify(data, null, 4), 'utf8');
    console.log(`Updated community.json for ${lang}`);
  }

  // Update admin.json
  const adminPath = path.join(localesDir, lang, 'admin.json');
  if (fs.existsSync(adminPath)) {
    const data = JSON.parse(fs.readFileSync(adminPath, 'utf8'));
    if (!data.community) data.community = {};
    const aData = adminTranslations[lang];
    data.community.locked = aData.locked;
    data.community.unlocked = aData.unlocked;
    data.community.lockThread = aData.lockThread;
    data.community.unlockThread = aData.unlockThread;
    
    if (!data.community.toast) data.community.toast = {};
    if (!data.community.toast.thread) data.community.toast.thread = {};
    data.community.toast.thread.lockSuccessTitle = aData.toastLockSuccessTitle;
    data.community.toast.thread.lockSuccessDescription = aData.toastLockSuccessDescription;
    data.community.toast.thread.unlockSuccessTitle = aData.toastUnlockSuccessTitle;
    data.community.toast.thread.unlockSuccessDescription = aData.toastUnlockSuccessDescription;

    fs.writeFileSync(adminPath, JSON.stringify(data, null, 4), 'utf8');
    console.log(`Updated admin.json for ${lang}`);
  }
}

console.log('Finished updating lock translations across all 11 languages.');
