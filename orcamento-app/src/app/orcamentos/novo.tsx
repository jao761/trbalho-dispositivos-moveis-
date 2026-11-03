import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppButton } from '@/components/app-button';
import { AppCard } from '@/components/app-card';
import { AppHeader } from '@/components/app-header';
import { AppInput } from '@/components/app-input';
import { AppScreen } from '@/components/app-screen';
import { SearchBar } from '@/components/search-bar';
import { SectionTitle } from '@/components/section-title';
import { AppColors, AppRadius } from '@/constants/app-theme';
import { clients as mockClients } from '@/mocks/clients';
import { products as mockProducts } from '@/mocks/products';
import { USE_MOCKS } from '@/services/api';
import { listClients } from '@/services/clients';
import { listProducts } from '@/services/products';
import { createQuote } from '@/services/quotes';
import type { Client } from '@/types/client';
import type { QuoteItem } from '@/types/quote';
import { formatCurrency, getQuoteSubtotal } from '@/utils/format';

export default function NewQuoteScreen() {
  const router = useRouter();
  const [clientsList, setClientsList] = useState<Client[]>(USE_MOCKS ? mockClients : []);
  const [clientId, setClientId] = useState(USE_MOCKS ? mockClients[0]?.id ?? '' : '');
  const [productsList, setProductsList] = useState(USE_MOCKS ? mockProducts : []);
  const [productSearch, setProductSearch] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [items, setItems] = useState<QuoteItem[]>([]);
  const [discountText, setDiscountText] = useState('0');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    listClients(clientSearch)
      .then((data) => {
        setClientsList(data);
        if (data.length > 0) {
          setClientId(data[0].id);
        } else {
          setClientId('');
        }
      })
      .catch((err: unknown) => setErrorMessage(err instanceof Error ? err.message : 'Não foi possível carregar os clientes.'));
  }, [clientSearch]);

  useEffect(() => {
    listProducts(productSearch)
      .then(setProductsList)
      .catch((err: unknown) => setErrorMessage(err instanceof Error ? err.message : 'Não foi possível carregar o catálogo.'));
  }, [productSearch]);

  const selectedClient = clientsList.find((client) => client.id === clientId) ?? clientsList[0];
  const matchingProducts = useMemo(() => productsList, [productsList]);

  const subtotal = getQuoteSubtotal(items);
  const discount = Math.min(subtotal, Math.max(0, Number(discountText.replace(',', '.')) || 0));
  const total = subtotal - discount;

  const addProduct = (productId: string) => {
    const product = productsList.find((item) => item.id === productId);
    if (!product) return;
    setItems((current) => {
      const previous = current.find((item) => item.productId === product.id);
      return previous
        ? current.map((item) => (item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item))
        : [...current, { id: `draft-${product.id}`, productId: product.id, productName: product.name, quantity: 1, unitPrice: product.price }];
    });
  };

  const changeQuantity = (itemId: string, change: number) =>
    setItems((current) => current.map((item) => (item.id === itemId ? { ...item, quantity: Math.max(1, item.quantity + change) } : item)));

  const removeItem = (itemId: string) => setItems((current) => current.filter((item) => item.id !== itemId));

  const handleGenerateQuote = async () => {
    if (!selectedClient?.id) {
      setErrorMessage('Selecione um cliente para o orçamento.');
      return;
    }
    if (items.length === 0) {
      setErrorMessage('Adicione ao menos um produto ao orçamento.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const created = await createQuote({
        clientId: selectedClient.id,
        discount,
        notes,
        items: items.map((it) => ({
          productId: it.productId,
          external_product_id: it.productId,
          productName: it.productName,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
        })),
      });

      router.push({ pathname: '/orcamentos/[id]', params: { id: created.id, created: '1' } } as never);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao gerar orçamento na API.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppScreen header={<AppHeader back title="Novo orçamento" subtitle="Monte uma nova proposta" />}>
      <View style={styles.page}>
        {errorMessage ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        <SectionTitle title="1. Cliente" />
        <SearchBar onChangeText={setClientSearch} placeholder="Pesquisar cliente" value={clientSearch} />
        <View style={styles.clientChoices}>
          {clientsList.slice(0, 5).map((client) => (
            <Pressable
              key={client.id}
              onPress={() => setClientId(client.id)}
              style={[styles.clientChoice, client.id === clientId && styles.clientChoiceActive]}>
              <Text style={[styles.clientChoiceText, client.id === clientId && styles.clientChoiceTextActive]}>
                {client.name}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.selectedClient}>
          Cliente selecionado: <Text style={styles.selectedClientStrong}>{selectedClient?.name || 'Nenhum'}</Text>
        </Text>

        <SectionTitle title="2. Produtos" />
        {!USE_MOCKS ? <Text style={styles.inputHint}>Catálogo sincronizado com a API de produtos.</Text> : null}
        <SearchBar onChangeText={setProductSearch} placeholder="Pesquisar produto" value={productSearch} />
        <ScrollView
          nestedScrollEnabled
          showsVerticalScrollIndicator
          style={styles.productList}
          contentContainerStyle={styles.productListContent}>
          {matchingProducts.map((product) => (
            <Pressable key={product.id} onPress={() => addProduct(product.id)} style={({ pressed }) => pressed && styles.pressed}>
              <AppCard style={styles.productCard}>
                <View>
                  <Text style={styles.productName}>{product.name}</Text>
                  <Text style={styles.stock}>Estoque: {product.stock}</Text>
                </View>
                <View style={styles.productRight}>
                  <Text style={styles.price}>{formatCurrency(product.price)}</Text>
                  <Text style={styles.addText}>Adicionar +</Text>
                </View>
              </AppCard>
            </Pressable>
          ))}
        </ScrollView>

        <SectionTitle title="3. Itens adicionados" />
        {items.length ? (
          items.map((item) => (
            <AppCard key={item.id} style={styles.itemCard}>
              <View style={styles.itemTop}>
                <View>
                  <Text style={styles.productName}>{item.productName}</Text>
                  <Text style={styles.stock}>{formatCurrency(item.unitPrice)} cada</Text>
                </View>
                <Text style={styles.itemTotal}>{formatCurrency(item.quantity * item.unitPrice)}</Text>
              </View>
              <View style={styles.itemBottom}>
                <View style={styles.counter}>
                  <Pressable onPress={() => changeQuantity(item.id, -1)} style={styles.counterButton}>
                    <Text style={styles.counterText}>−</Text>
                  </Pressable>
                  <Text style={styles.quantity}>{item.quantity}</Text>
                  <Pressable onPress={() => changeQuantity(item.id, 1)} style={styles.counterButton}>
                    <Text style={styles.counterText}>+</Text>
                  </Pressable>
                </View>
                <Pressable onPress={() => removeItem(item.id)}>
                  <Text style={styles.remove}>Remover</Text>
                </Pressable>
              </View>
            </AppCard>
          ))
        ) : (
          <Text style={styles.empty}>Adicione produtos para montar o orçamento.</Text>
        )}

        <SectionTitle title="4. Condições" />
        <AppInput keyboardType="decimal-pad" label="Desconto" onChangeText={setDiscountText} placeholder="0,00" value={discountText} />
        <Text style={styles.inputHint}>Informe o desconto em reais.</Text>

        <Text style={styles.notesLabel}>Observações</Text>
        <TextInput
          accessibilityLabel="Observações"
          multiline
          onChangeText={setNotes}
          placeholder="Adicione uma observação para o cliente"
          placeholderTextColor={AppColors.placeholder}
          style={styles.notesInput}
          textAlignVertical="top"
          value={notes}
        />

        <AppCard style={styles.summary}>
          <SummaryLine label="Subtotal" value={formatCurrency(subtotal)} />
          <SummaryLine label="Desconto" value={`− ${formatCurrency(discount)}`} />
          <View style={styles.totalLine}>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
          </View>
        </AppCard>

        <AppButton
          label={loading ? 'Gerando orçamento...' : 'Gerar orçamento'}
          onPress={handleGenerateQuote}
        />
      </View>
    </AppScreen>
  );
}

function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryLine}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: 13 },
  errorBox: { backgroundColor: '#FDE8E8', borderColor: '#F98080', borderWidth: 1, borderRadius: 8, padding: 10 },
  errorText: { color: '#9B1C1C', fontSize: 13, fontWeight: '600' },
  clientChoices: { gap: 8 },
  clientChoice: { backgroundColor: AppColors.surface, borderColor: AppColors.inputBorder, borderRadius: AppRadius.sm, borderWidth: 1, padding: 12 },
  clientChoiceActive: { backgroundColor: AppColors.infoSoft, borderColor: AppColors.primary },
  clientChoiceText: { color: AppColors.ink, fontSize: 13, fontWeight: '700' },
  clientChoiceTextActive: { color: AppColors.primaryDark },
  selectedClient: { color: AppColors.muted, fontSize: 12, marginBottom: 6 },
  selectedClientStrong: { color: AppColors.primaryDark, fontWeight: '800' },
  productCard: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: -5 },
  productList: { maxHeight: 330 },
  productListContent: { gap: 5, paddingBottom: 4 },
  productName: { color: AppColors.ink, fontSize: 14, fontWeight: '800' },
  stock: { color: AppColors.muted, fontSize: 11, marginTop: 4 },
  productRight: { alignItems: 'flex-end', gap: 6 },
  price: { color: AppColors.primaryDark, fontSize: 14, fontWeight: '800' },
  addText: { color: AppColors.primary, fontSize: 11, fontWeight: '800' },
  itemCard: { gap: 13 },
  itemTop: { alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between' },
  itemTotal: { color: AppColors.primaryDark, fontSize: 15, fontWeight: '800' },
  itemBottom: { alignItems: 'center', borderTopColor: AppColors.line, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12 },
  counter: { alignItems: 'center', backgroundColor: AppColors.infoSoft, borderRadius: AppRadius.pill, flexDirection: 'row', gap: 14, padding: 4 },
  counterButton: { alignItems: 'center', backgroundColor: AppColors.surface, borderRadius: 14, height: 28, justifyContent: 'center', width: 28 },
  counterText: { color: AppColors.primaryDark, fontSize: 17, fontWeight: '700' },
  quantity: { color: AppColors.ink, fontSize: 14, fontWeight: '800', minWidth: 12, textAlign: 'center' },
  remove: { color: AppColors.danger, fontSize: 12, fontWeight: '800' },
  empty: { color: AppColors.muted, fontSize: 13, textAlign: 'center' },
  inputHint: { color: AppColors.muted, fontSize: 11, marginTop: -10 },
  notesLabel: { color: AppColors.ink, fontSize: 13, fontWeight: '700', marginTop: 5 },
  notesInput: { backgroundColor: AppColors.surface, borderColor: AppColors.inputBorder, borderRadius: AppRadius.sm, borderWidth: 1, color: AppColors.ink, fontSize: 14, height: 100, padding: 12 },
  summary: { backgroundColor: AppColors.infoSoft, gap: 11 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { color: AppColors.muted, fontSize: 13 },
  summaryValue: { color: AppColors.ink, fontSize: 13, fontWeight: '700' },
  totalLine: { borderTopColor: '#BED7EA', borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: 2, paddingTop: 12 },
  totalLabel: { color: AppColors.primaryDark, fontSize: 14, fontWeight: '800' },
  totalValue: { color: AppColors.primaryDark, fontSize: 19, fontWeight: '800' },
  secondaryButton: { marginTop: -3 },
  pressed: { opacity: 0.7 },
});
