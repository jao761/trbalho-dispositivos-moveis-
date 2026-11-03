import { useEffect, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, Text, View } from 'react-native';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system/legacy';
import { EncodingType } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useLocalSearchParams } from 'expo-router';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { AppHeader } from '@/components/app-header';
import { AppScreen } from '@/components/app-screen';
import { AppColors } from '@/constants/app-theme';
import { getQuote } from '@/services/quotes';
import { getActiveCompany } from '@/services/session';
import type { Quote } from '@/types/quote';
import { formatCurrency } from '@/utils/format';

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function quoteHtml(quote: Quote, companyName: string) {
  const items = quote.items
    .map((item) => `<tr><td><strong>${escapeHtml(item.productName)}</strong><small>${formatCurrency(item.unitPrice)} por unidade</small></td><td>${item.quantity}</td><td>${formatCurrency(item.quantity * item.unitPrice)}</td></tr>`)
    .join('');
  const discount = quote.discount || 0;
  const subtotal = quote.subtotal ?? quote.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const notes = quote.notes ? `<section class="notes"><h3>Observações</h3><p>${escapeHtml(quote.notes)}</p></section>` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    @page { margin: 32px 28px; }
    * { box-sizing: border-box; }
    body { margin: 0; background: #F7FAFC; color: #10283D; font-family: Arial, Helvetica, sans-serif; }
    .page { padding: 28px; }
    .header { background: #0B3557; border-radius: 18px; color: #FFFFFF; padding: 26px; }
    .eyebrow { color: #A9D2F3; font-size: 11px; font-weight: bold; letter-spacing: 2px; }
    h1 { font-size: 28px; margin: 8px 0 4px; }
    .company { color: #D9EBF8; font-size: 13px; }
    .number { background: #17669E; border-radius: 18px; color: #FFFFFF; float: right; font-size: 12px; font-weight: bold; padding: 9px 12px; }
    .info { background: #FFFFFF; border: 1px solid #E3EBF1; border-radius: 14px; margin-top: 16px; padding: 16px; }
    .info-grid { display: flex; justify-content: space-between; }
    .label { color: #607385; font-size: 10px; font-weight: bold; text-transform: uppercase; }
    .value { font-size: 13px; font-weight: bold; margin-top: 5px; }
    table { background: #FFFFFF; border-collapse: separate; border-spacing: 0; border: 1px solid #E3EBF1; border-radius: 14px; margin-top: 16px; overflow: hidden; width: 100%; }
    th { background: #E7F2FB; color: #0B3557; font-size: 10px; padding: 12px; text-align: left; text-transform: uppercase; }
    td { border-top: 1px solid #E3EBF1; font-size: 12px; padding: 12px; }
    td:nth-child(2), td:nth-child(3), th:nth-child(2), th:nth-child(3) { text-align: right; width: 100px; }
    small { color: #607385; display: block; font-size: 10px; margin-top: 4px; }
    .summary { background: #E7F2FB; border-radius: 14px; margin-top: 16px; padding: 16px; }
    .line { display: flex; justify-content: space-between; padding: 5px 0; }
    .total { border-top: 1px solid #BED7EA; color: #0B3557; font-size: 18px; font-weight: bold; margin-top: 8px; padding-top: 12px; }
    .notes { background: #FFFFFF; border-left: 4px solid #17669E; border-radius: 10px; margin-top: 16px; padding: 12px 16px; }
    .notes h3 { color: #0B3557; font-size: 12px; margin: 0 0 5px; }
    .notes p { color: #607385; font-size: 12px; line-height: 1.5; margin: 0; }
    .footer { color: #8EA0AF; font-size: 10px; margin-top: 24px; text-align: center; }
  </style></head><body><main class="page">
    <header class="header"><span class="number">#${escapeHtml(quote.number)}</span><div class="eyebrow">PROPOSTA COMERCIAL</div><h1>Orçamento</h1><div class="company">${escapeHtml(companyName)}</div></header>
    <section class="info"><div class="info-grid"><div><div class="label">Cliente</div><div class="value">${escapeHtml(quote.clientName)}</div></div><div><div class="label">Emissão</div><div class="value">${escapeHtml(quote.createdAt || '-')}</div></div><div><div class="label">Validade</div><div class="value">${escapeHtml(quote.validUntil || '10 dias')}</div></div></div></section>
    <table><thead><tr><th>Produto</th><th>Quantidade</th><th>Total</th></tr></thead><tbody>${items}</tbody></table>
    <section class="summary"><div class="line"><span>Subtotal</span><strong>${formatCurrency(subtotal)}</strong></div><div class="line"><span>Desconto</span><strong>− ${formatCurrency(discount)}</strong></div><div class="line total"><span>TOTAL</span><strong>${formatCurrency(quote.total || 0)}</strong></div></section>
    ${notes}<div class="footer">Obrigado pela preferência · ${escapeHtml(companyName)}</div>
  </main></body></html>`;
}

const PDF_MIME_TYPE = 'application/pdf';

function quoteShareMessage(quote: Quote, companyName: string) {
  const subtotal = quote.subtotal ?? quote.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const discount = quote.discount || 0;
  const total = quote.total ?? subtotal - discount;
  const itemLines = quote.items.length
    ? quote.items
      .map((item, index) => [
        `${index + 1}. ${item.productName}`,
        `   Quantidade: ${item.quantity}`,
        `   Valor unitário: ${formatCurrency(item.unitPrice)}`,
        `   Subtotal: ${formatCurrency(item.quantity * item.unitPrice)}`,
      ].join('\n'))
      .join('\n')
    : 'Nenhum produto informado.';

  return [
    `ORÇAMENTO #${quote.number}`,
    `Empresa: ${companyName}`,
    `Cliente: ${quote.clientName}`,
    `Data de emissão: ${quote.createdAt || 'Não informada'}`,
    `Validade: ${quote.validUntil || 'Não informada'}`,
    `Status: ${quote.status}`,
    '',
    'PRODUTOS',
    itemLines,
    '',
    'RESUMO FINANCEIRO',
    `Subtotal: ${formatCurrency(subtotal)}`,
    `Desconto: ${formatCurrency(discount)}`,
    `Total: ${formatCurrency(total)}`,
    ...(quote.notes ? ['', `Observações: ${quote.notes}`] : []),
    '',
    'Obrigado pela preferência!',
  ].join('\n');
}

async function generateLocalPdf(html: string, quoteNumber: string) {
  const documentDirectory = FileSystem.documentDirectory;
  if (!documentDirectory) {
    throw new Error('O armazenamento local do aplicativo não está disponível.');
  }

  const result = await Print.printToFileAsync({ html, base64: true });
  console.log('[PDF] URI original:', result.uri);
  console.log('[PDF] páginas geradas:', result.numberOfPages);
  if (!result.base64) {
    throw new Error('A API de impressão não retornou o conteúdo do PDF.');
  }

  const safeNumber = quoteNumber.replace(/[^a-zA-Z0-9_-]/g, '_') || 'orcamento';
  const targetUri = `${documentDirectory}orcamento-${safeNumber}-${Date.now()}.pdf`;
  await FileSystem.writeAsStringAsync(targetUri, result.base64, { encoding: EncodingType.Base64 });

  const targetInfo = await FileSystem.getInfoAsync(targetUri);
  console.log('[PDF] URI local:', targetUri);
  const targetSize = targetInfo.exists && 'size' in targetInfo ? targetInfo.size : 0;
  console.log('[PDF] arquivo local:', targetInfo.exists, targetSize);
  console.log('[PDF] MIME type:', PDF_MIME_TYPE);

  if (!targetInfo.exists || !targetSize) {
    throw new Error('Não foi possível salvar o PDF localmente ou o arquivo ficou vazio.');
  }

  return { targetUri, targetSize };
}

export default function ShareScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const company = getActiveCompany();

  useEffect(() => {
    if (!id) {
      // The route without an identifier is an invalid document request.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    getQuote(id).then(setQuote).catch((error: unknown) => setFeedback(error instanceof Error ? error.message : 'Não foi possível carregar o orçamento.')).finally(() => setLoading(false));
  }, [id]);

  const generatePdf = async () => {
    if (!quote) return;
    setPdfLoading(true);
    setFeedback('');

    try {
      const { targetUri: localUri } = await generateLocalPdf(quoteHtml(quote, company?.name || 'Sua empresa'), quote.number);
      const sharingAvailable = await Sharing.isAvailableAsync();
      console.log('[PDF] compartilhamento disponível:', sharingAvailable);

      if (!sharingAvailable) {
        setFeedback(`PDF gerado em ${localUri}, mas o compartilhamento não está disponível neste dispositivo.`);
        return;
      }

      await Sharing.shareAsync(localUri, {
        dialogTitle: 'Compartilhar orçamento',
        mimeType: PDF_MIME_TYPE,
        UTI: 'com.adobe.pdf',
      });
      setFeedback('PDF gerado e compartilhado.');
    } catch (error: unknown) {
      console.error('[PDF] falha ao gerar ou compartilhar:', error);
      setFeedback(error instanceof Error ? error.message : 'Não foi possível gerar ou compartilhar o PDF.');
    } finally {
      setPdfLoading(false);
    }
  };

  const downloadPdf = async () => {
    if (!quote) return;
    setPdfLoading(true);
    setFeedback('');

    try {
      const { targetUri, targetSize } = await generateLocalPdf(quoteHtml(quote, company?.name || 'Sua empresa'), quote.number);
      setFeedback(`PDF salvo no armazenamento do aplicativo (${targetSize} bytes).`);
      console.log('[PDF] download concluído:', targetUri);
    } catch (error: unknown) {
      console.error('[PDF] falha ao salvar:', error);
      setFeedback(error instanceof Error ? error.message : 'Não foi possível salvar o PDF.');
    } finally {
      setPdfLoading(false);
    }
  };

  const shareText = async () => {
    if (!quote) return;
    try {
      await Share.share({
        title: `Orçamento #${quote.number}`,
        message: quoteShareMessage(quote, company?.name || 'Sua empresa'),
      });
      setFeedback('Orçamento completo enviado para o compartilhamento do dispositivo.');
    } catch (error: unknown) {
      setFeedback(error instanceof Error ? error.message : 'Não foi possível compartilhar o resumo do orçamento.');
    }
  };

  if (loading) return <AppScreen header={<AppHeader back title="Compartilhar orçamento" />}><ActivityIndicator color={AppColors.primary} style={styles.loading} /></AppScreen>;
  if (!quote) return <AppScreen header={<AppHeader back title="Compartilhar orçamento" />}><Text style={styles.error}>{feedback || 'Orçamento não encontrado.'}</Text></AppScreen>;

  return <AppScreen header={<AppHeader back title="Compartilhar orçamento" subtitle="Documento comercial" />}><View style={styles.page}><AppCard style={styles.preview}><Text style={styles.previewTitle}>ORÇAMENTO #{quote.number}</Text><Text style={styles.previewCopy}>{quote.clientName} · {formatCurrency(quote.total || 0)}</Text></AppCard><AppButton label={pdfLoading ? 'Preparando PDF...' : 'Gerar e compartilhar PDF'} onPress={() => void generatePdf()} /><AppButton label="Baixar PDF" onPress={() => void downloadPdf()} variant="secondary" /><AppButton label="Compartilhar resumo" onPress={() => void shareText()} variant="secondary" />{feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}</View></AppScreen>;
}

const styles = StyleSheet.create({
  page: { gap: 12 },
  loading: { marginTop: 40 },
  preview: { backgroundColor: AppColors.primaryDark },
  previewTitle: { color: AppColors.surface, fontSize: 14, fontWeight: '900' },
  previewCopy: { color: '#D8EDFC', fontSize: 12, marginTop: 5 },
  feedback: { color: AppColors.success, fontSize: 12, textAlign: 'center' },
  error: { color: AppColors.danger, padding: 20 },
});
