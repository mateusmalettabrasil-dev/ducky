// Configuração dos lembretes (push). A chave pública VAPID pode ficar no código; a privada fica só no n8n.
export const VAPID_PUBLICA = 'BD39HRm9mZAotzNgLSIsBh-p3lAHnEW0YI19uR7Qai0TGdagWY9AHsxifwMaRDdwVi682cXCOayN-OvLybRIQSQ';
// Webhook do n8n que guarda a inscrição e o estado do dia. Vazio = lembretes ainda não ligados no servidor.
export const WEBHOOK_LEMBRETES = 'https://n8n.srv1730351.hstgr.cloud/webhook/ducky-lembretes';
