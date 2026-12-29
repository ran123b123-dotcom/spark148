/* הקובץ ש-OneSignal מצפה לו. קודם כל טוענים את הקוד של OneSignal, ואחר כך את הלוגיקה שלנו (sw.js). */
try { importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js'); } catch (e) {}
importScripts('sw.js');
